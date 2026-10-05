using System.Net.Http.Json;
using System.Text.Json;
using CobraBotPro.Application.Services;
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

            var payload = tokens.Select(t => new
            {
                to = t.Token,
                title,
                body,
                data,
                badge,
                categoryId,
                sound = "default",
                channelId = "expenses",
            });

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
