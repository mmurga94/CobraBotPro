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

            var payload = BuildMessages(tokens, title, body, data, badge, categoryId, presentedByApp);

            var response = await httpClient.PostAsJsonAsync(ExpoPushEndpoint, payload, cancellationToken);
            var responseBody = await response.Content.ReadAsStringAsync(cancellationToken);

            if (!response.IsSuccessStatusCode)
            {
                logger.LogWarning("Expo Push respondió {StatusCode}: {Body}", (int)response.StatusCode, responseBody);
                return;
            }

            await RemoveUnregisteredTokensAsync(tokens.Select(t => t.Token).ToList(), responseBody);
        }
        catch (Exception ex)
        {
            // Un fallo de push nunca debe tumbar la ingesta que lo disparó.
            logger.LogError(ex, "Error enviando push notification.");
        }
    }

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
    /// Expo devuelve un ticket por token, en el mismo orden. DeviceNotRegistered significa que la
    /// app se desinstaló o el token rotó: se borra para no seguir enviando a la nada.
    /// </summary>
    private async Task RemoveUnregisteredTokensAsync(IReadOnlyList<string> tokens, string responseBody)
    {
        using var document = JsonDocument.Parse(responseBody);

        if (!document.RootElement.TryGetProperty("data", out var tickets) || tickets.ValueKind != JsonValueKind.Array)
            return;

        var index = 0;
        foreach (var ticket in tickets.EnumerateArray())
        {
            if (index >= tokens.Count) break;

            var isUnregistered = ticket.TryGetProperty("details", out var details)
                && details.TryGetProperty("error", out var error)
                && error.GetString() == "DeviceNotRegistered";

            if (isUnregistered)
            {
                logger.LogInformation("Eliminando token de dispositivo no registrado.");
                await deviceTokenRepository.DeleteAsync(tokens[index]);
            }

            index++;
        }
    }
}
