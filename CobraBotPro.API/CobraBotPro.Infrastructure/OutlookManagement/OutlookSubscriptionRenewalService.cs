using CobraBotPro.Application.OutlookServices.SyncOutlookInbox.RequestAndHandler;
using CobraBotPro.Application.Services;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace CobraBotPro.Infrastructure.OutlookManagement;

/// <summary>
/// Red de seguridad de las conexiones de Outlook. Las suscripciones se mantienen vivas con los avisos de
/// reautorización que Graph manda más o menos cada hora; esto cubre cuando esos avisos no llegan (p. ej. la
/// API estuvo caída) y, al arrancar, lo que quedó en la cola en memoria del webhook: renueva cada suscripción
/// y recupera los correos que no se procesaron.
/// </summary>
public class OutlookSubscriptionRenewalService(
    IServiceScopeFactory scopeFactory,
    ILogger<OutlookSubscriptionRenewalService> logger) : BackgroundService
{
    private static readonly TimeSpan Interval = TimeSpan.FromHours(6);

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(Interval);

        do
        {
            try
            {
                await SyncAllAsync(stoppingToken);
            }
            catch (Exception ex) when (!stoppingToken.IsCancellationRequested)
            {
                logger.LogError(ex, "Error recorriendo las conexiones de Outlook.");
            }
        }
        while (await timer.WaitForNextTickAsync(stoppingToken));
    }

    private async Task SyncAllAsync(CancellationToken cancellationToken)
    {
        List<Guid> userIds;
        await using (var scope = scopeFactory.CreateAsyncScope())
        {
            var connections = await scope.ServiceProvider.GetRequiredService<IOutlookConnectionRepository>().GetActiveAsync();
            userIds = connections.Select(c => c.UserId).ToList();
        }

        foreach (var userId in userIds)
        {
            // Un scope por usuario: lo que una sincronización fallida deja en el DbContext no puede guardarse
            // con el usuario siguiente.
            await using var scope = scopeFactory.CreateAsyncScope();
            using var userScope = scope.ServiceProvider.GetRequiredService<ICurrentUserService>().BeginUserScope(userId);

            try
            {
                await scope.ServiceProvider.GetRequiredService<IMediator>().Send(new SyncOutlookInboxRequest(), cancellationToken);
            }
            catch (Exception ex) when (!cancellationToken.IsCancellationRequested)
            {
                logger.LogError(ex, "Error sincronizando el Outlook del usuario {UserId}.", userId);
            }
        }
    }
}
