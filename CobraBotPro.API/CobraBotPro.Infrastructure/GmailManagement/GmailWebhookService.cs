using System.Text;
using System.Text.Json;
using CobraBotPro.Application.GmailServices.IngestGmailMessages.RequestAndHandler;
using CobraBotPro.Application.Services;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;
using Microsoft.Extensions.Logging;

namespace CobraBotPro.Infrastructure.GmailManagement;

/// <summary>
/// Procesa la notificación push de Pub/Sub. Llega sin sesión: lo único que la identifica es la
/// dirección de correo, así que se resuelve el usuario y se abre un scope manual.
/// </summary>
public class GmailWebhookService(
    IGmailConnectionRepository connectionRepository,
    ICurrentUserService currentUserService,
    IMediator mediator,
    ILogger<GmailWebhookService> logger)
{
    public async Task ProcessWebhookAsync(JsonElement payload, CancellationToken cancellationToken = default)
    {
        var notification = Decode(payload);
        if (notification is null) return;

        var connection = await connectionRepository.GetByEmailAddressAsync(notification.EmailAddress);
        if (connection is null || !connection.IsActive)
        {
            logger.LogWarning("Notificación de Gmail para {Email} sin conexión activa; se ignora.", notification.EmailAddress);
            return;
        }

        try
        {
            using var scope = currentUserService.BeginUserScope(connection.UserId);
            var created = await mediator.Send(new IngestGmailMessagesRequest(), cancellationToken);

            logger.LogInformation("Notificación de Gmail para {Email} procesada: {Created} gasto(s) pendiente(s).",
                notification.EmailAddress, created);
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Error procesando la notificación de Gmail para {Email}.", notification.EmailAddress);
        }
    }

    private GmailNotification? Decode(JsonElement payload)
    {
        if (!payload.TryGetProperty("message", out var message)
            || !message.TryGetProperty("data", out var data)
            || data.GetString() is not { Length: > 0 } encoded)
        {
            logger.LogWarning("Payload de Pub/Sub sin message.data; se ignora.");
            return null;
        }

        try
        {
            var json = Encoding.UTF8.GetString(Convert.FromBase64String(encoded));
            var notification = JsonSerializer.Deserialize<GmailNotification>(json, new JsonSerializerOptions(JsonSerializerDefaults.Web));

            if (notification is null || string.IsNullOrWhiteSpace(notification.EmailAddress))
            {
                logger.LogWarning("Notificación de Gmail sin emailAddress; se ignora.");
                return null;
            }

            return notification;
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "No se pudo decodificar el message.data de Pub/Sub.");
            return null;
        }
    }

    private record GmailNotification(string EmailAddress, long HistoryId);
}
