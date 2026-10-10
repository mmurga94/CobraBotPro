using CobraBotPro.Application.OutlookServices.IngestOutlookMessage.RequestAndHandler;
using CobraBotPro.Application.OutlookServices.SyncOutlookInbox.RequestAndHandler;
using CobraBotPro.Application.Services;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace CobraBotPro.Infrastructure.OutlookManagement;

/// <summary>
/// Procesa, de a una, las notificaciones que encoló el webhook de Graph. Llegan sin sesión: el id de la
/// suscripción es lo único que dice de quién son, así que se resuelve el usuario y se abre un scope manual.
/// </summary>
public class OutlookNotificationWorker(
    OutlookNotificationQueue queue,
    IServiceScopeFactory scopeFactory,
    ILogger<OutlookNotificationWorker> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        await foreach (var notification in queue.ReadAllAsync(stoppingToken))
        {
            try
            {
                await ProcessAsync(notification, stoppingToken);
            }
            catch (Exception ex) when (ex is not OperationCanceledException || !stoppingToken.IsCancellationRequested)
            {
                logger.LogError(ex, "Error procesando la notificación de Outlook de la suscripción {SubscriptionId}.", notification.SubscriptionId);
            }
        }
    }

    private async Task ProcessAsync(OutlookNotification notification, CancellationToken cancellationToken)
    {
        // Un scope por notificación: si una falla a mitad de camino, lo que dejó en el DbContext no se guarda
        // con la siguiente (y con el usuario de la siguiente).
        await using var scope = scopeFactory.CreateAsyncScope();
        var provider = scope.ServiceProvider;

        var connection = await provider.GetRequiredService<IOutlookConnectionRepository>()
            .GetBySubscriptionIdAsync(notification.SubscriptionId);

        if (connection is null || !connection.IsActive || connection.NeedsReconnect)
        {
            logger.LogInformation("Notificación de Outlook de la suscripción {SubscriptionId} sin conexión activa; se ignora.",
                notification.SubscriptionId);
            return;
        }

        object? request = notification.LifecycleEvent is { } lifecycleEvent
            ? SyncOutlookInboxRequest.ForLifecycleEvent(lifecycleEvent)
            : new IngestOutlookMessageRequest { MessageId = notification.MessageId! };

        if (request is null)
        {
            logger.LogWarning("Aviso de ciclo de vida de Outlook desconocido: {LifecycleEvent}.", notification.LifecycleEvent);
            return;
        }

        using var userScope = provider.GetRequiredService<ICurrentUserService>().BeginUserScope(connection.UserId);
        await provider.GetRequiredService<IMediator>().Send(request, cancellationToken);
    }
}
