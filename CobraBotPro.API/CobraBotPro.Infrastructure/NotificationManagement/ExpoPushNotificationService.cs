using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Nodes;
using CobraBotPro.Application.Services;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.Enums;
using CobraBotPro.Domain.RepositoryInterfaces;
using Microsoft.Extensions.Logging;

namespace CobraBotPro.Infrastructure.NotificationManagement;

internal class ExpoPushNotificationService(
    HttpClient httpClient,
    IDeviceTokenRepository deviceTokenRepository,
    ExpoPushReceiptQueue receiptQueue,
    ILogger<ExpoPushNotificationService> logger) : IPushNotificationService
{
    private const string ExpoPushEndpoint = "https://exp.host/--/api/v2/push/send";

    public async Task SendToCurrentUserAsync(
        string title,
        string body,
        object? data = null,
        int? badge = null,
        string? categoryId = null,
        bool presentedByApp = false,
        CancellationToken cancellationToken = default)
    {
        try
        {
            var tokens = (await deviceTokenRepository.GetForCurrentUserAsync()).ToList();
            if (tokens.Count == 0)
            {
                logger.LogInformation("El usuario no tiene dispositivos registrados; no se envía push.");
                return;
            }

            await PostAsync(tokens, BuildMessages(tokens, title, body, data, badge, categoryId, presentedByApp), cancellationToken);
        }
        catch (Exception ex)
        {
            // Un fallo de push nunca debe tumbar la ingesta que lo disparó.
            logger.LogError(ex, "Error enviando push notification.");
        }
    }

    public async Task SendPendingAlarmAsync(
        IReadOnlyCollection<DeviceToken> devices,
        PendingAlarmPush push,
        CancellationToken cancellationToken = default)
    {
        try
        {
            var tokens = devices.ToList();
            await PostAsync(tokens, BuildPendingAlarmMessages(tokens, push), cancellationToken);
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Error enviando la alarma de pendientes.");
        }
    }

    private async Task PostAsync(IReadOnlyList<DeviceToken> tokens, List<object> messages, CancellationToken cancellationToken)
    {
        var response = await httpClient.PostAsJsonAsync(ExpoPushEndpoint, messages, cancellationToken);
        var responseBody = await response.Content.ReadAsStringAsync(cancellationToken);

        if (!response.IsSuccessStatusCode)
        {
            logger.LogWarning("Expo Push respondió {StatusCode}: {Body}", (int)response.StatusCode, responseBody);
            return;
        }

        await HandleTicketsAsync(tokens, responseBody);
    }

    /// <summary>
    /// La alarma de pendientes, un mensaje por dispositivo. Vive 10 minutos (lo que tarda en volver a sonar): si el
    /// teléfono estuvo sin señal, no suena tarde una que ya no corresponde.
    /// </summary>
    internal static List<object> BuildPendingAlarmMessages(IEnumerable<DeviceToken> tokens, PendingAlarmPush push)
    {
        const int ttlSeconds = 600;
        return tokens.Select(t => t.Platform == DevicePlatform.Android
            // Silenciosa, como la de los consumos: la app la hace sonar como alarma (pendingAlarm.ts).
            ? (object)new
            {
                to = t.Token,
                data = new { action = PendingAlarmAction, title = push.Title, body = push.Body, offToken = push.OffToken },
                priority = "high",
                ttl = ttlSeconds,
            }
            : new
            {
                to = t.Token,
                title = push.Title,
                body = push.Body,
                sound = "default",
                priority = "high",
                // Pasa el modo No molestar (el iPhone en silencio igual solo vibra). La app tiene el permiso
                // "Time Sensitive Notifications" (app.json).
                interruptionLevel = "time-sensitive",
                // Con el botón "Apagar por hoy" (pendingAlarm.ts).
                categoryId = "pendingAlarm",
                data = new { action = PendingAlarmAction },
                ttl = ttlSeconds,
            }).ToList();
    }

    internal const string PendingAlarmAction = "pending-alarm";

    /// <summary>Un mensaje de Expo Push por dispositivo, en el mismo orden que los tokens.</summary>
    internal static List<object> BuildMessages(
        IEnumerable<DeviceToken> tokens,
        string title,
        string body,
        object? data,
        int? badge,
        string? categoryId,
        bool presentedByApp)
    {
        return tokens.Select(t => t.Platform == DevicePlatform.Android && presentedByApp
            // Push silenciosa: sin title/body/channelId Expo la manda a FCM como mensaje de datos, que
            // llega a la app aunque esté cerrada. Alta prioridad para que Android no la demore.
            ? (object)new { to = t.Token, data = WithPresentation(data, title, body, categoryId), priority = "high" }
            : NormalMessage(t.Token, title, body, data, badge, categoryId)).ToList();
    }

    /// <summary>
    /// Push que pinta el sistema. Los opcionales que faltan no se mandan: con un <c>"categoryId": null</c>
    /// Expo rechaza el envío entero ("Expected string, received null").
    /// </summary>
    private static JsonObject NormalMessage(string to, string title, string body, object? data, int? badge, string? categoryId)
    {
        var message = new JsonObject
        {
            ["to"] = to,
            ["title"] = title,
            ["body"] = body,
            ["sound"] = "default",
            ["channelId"] = "expenses",
            // Sin prioridad, Expo usa la normal en Android, que se demora con el teléfono en reposo: justo
            // cuando el usuario está en la computadora esperando la de confirmar el reenvío de Gmail. En iOS la
            // alta ya es la de por defecto.
            ["priority"] = "high",
        };
        if (data is not null) message["data"] = JsonSerializer.SerializeToNode(data, JsonSerializerOptions.Web);
        if (badge is not null) message["badge"] = badge.Value;
        if (categoryId is not null) message["categoryId"] = categoryId;
        return message;
    }

    private static JsonObject WithPresentation(object? data, string title, string body, string? categoryId)
    {
        var payload = JsonSerializer.SerializeToNode(data ?? new { }, JsonSerializerOptions.Web)!.AsObject();
        payload["title"] = title;
        payload["body"] = body;
        if (categoryId is not null) payload["categoryId"] = categoryId;
        return payload;
    }

    /// <summary>
    /// Expo devuelve un ticket por token, en el mismo orden. Uno "ok" solo dice que Expo recibió la push: si
    /// llegó a Apple o Google lo dice su receipt, que revisa <see cref="ExpoPushReceiptWorker"/> más tarde.
    /// DeviceNotRegistered significa que la app se desinstaló o el token rotó: se borra para no seguir
    /// enviando a la nada.
    /// </summary>
    private async Task HandleTicketsAsync(IReadOnlyList<DeviceToken> tokens, string responseBody)
    {
        var accepted = new List<ExpoPushTicket>();

        foreach (var (token, ticket) in tokens.Zip(ExpoPushResult.ReadTickets(responseBody)))
        {
            if (ticket.Ok)
            {
                if (ticket.ReceiptId is { } receiptId)
                    accepted.Add(new ExpoPushTicket(receiptId, token.Token, token.Platform, token.UserId));
            }
            else if (ticket.Error == ExpoPushResult.DeviceNotRegistered)
            {
                logger.LogInformation("Eliminando token de dispositivo no registrado.");
                await deviceTokenRepository.DeleteAsync(token.Token);
            }
            else
            {
                logger.LogWarning("Expo no aceptó la push para un dispositivo {Platform}: {Error}. {Message}",
                    token.Platform, ticket.Error, ticket.Message);
            }
        }

        if (accepted.Count > 0) receiptQueue.Enqueue(accepted);
    }
}
