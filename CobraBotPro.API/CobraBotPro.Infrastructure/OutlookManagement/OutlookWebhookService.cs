using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace CobraBotPro.Infrastructure.OutlookManagement;

/// <summary>
/// Recibe las notificaciones de Graph (pueden venir varias en un mismo POST, de distintas suscripciones):
/// descarta las que no traen nuestro clientState y encola el resto para el worker.
/// </summary>
public class OutlookWebhookService(
    OutlookNotificationQueue queue,
    IConfiguration configuration,
    ILogger<OutlookWebhookService> logger)
{
    /// <param name="lifecycle">
    /// Si vienen al endpoint de ciclo de vida (reautorizar, suscripción borrada, notificaciones perdidas)
    /// en vez de avisar correos nuevos.
    /// </param>
    public void Enqueue(JsonElement payload, bool lifecycle)
    {
        var clientState = configuration["Microsoft:WebhookClientState"];
        if (string.IsNullOrEmpty(clientState))
        {
            logger.LogError("Microsoft:WebhookClientState not configured.");
            return;
        }

        if (!payload.TryGetProperty("value", out var notifications) || notifications.ValueKind != JsonValueKind.Array)
        {
            logger.LogWarning("Notificación de Graph sin value; se ignora.");
            return;
        }

        foreach (var notification in notifications.EnumerateArray())
        {
            // Sin nuestro clientState no viene de Graph: alguien que conoce la URL intenta meter notificaciones.
            if (!ConstantTimeEquals(StringOrNull(notification, "clientState"), clientState))
            {
                logger.LogWarning("Notificación de Graph con clientState inválido; se descarta.");
                continue;
            }

            if (StringOrNull(notification, "subscriptionId") is not { } subscriptionId) continue;

            if (lifecycle)
            {
                if (StringOrNull(notification, "lifecycleEvent") is { } lifecycleEvent)
                    queue.Enqueue(new OutlookNotification(subscriptionId, null, lifecycleEvent));
            }
            else if (notification.TryGetProperty("resourceData", out var resourceData)
                     && StringOrNull(resourceData, "id") is { } messageId)
            {
                queue.Enqueue(new OutlookNotification(subscriptionId, messageId, null));
            }
        }
    }

    private static string? StringOrNull(JsonElement element, string property)
        => element.ValueKind == JsonValueKind.Object
           && element.TryGetProperty(property, out var value)
           && value.ValueKind == JsonValueKind.String
            ? value.GetString()
            : null;

    private static bool ConstantTimeEquals(string? received, string expected)
    {
        if (string.IsNullOrEmpty(received)) return false;
        var receivedBytes = Encoding.UTF8.GetBytes(received);
        var expectedBytes = Encoding.UTF8.GetBytes(expected);
        return receivedBytes.Length == expectedBytes.Length && CryptographicOperations.FixedTimeEquals(receivedBytes, expectedBytes);
    }
}
