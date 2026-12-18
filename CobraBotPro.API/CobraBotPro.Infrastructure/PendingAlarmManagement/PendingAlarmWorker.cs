using CobraBotPro.Application.PendingAlarmServices.RingPendingAlarm.RequestAndHandler;
using CobraBotPro.Application.Services;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace CobraBotPro.Infrastructure.PendingAlarmManagement;

/// <summary>
/// Una vez por minuto, por cada usuario con la alarma de pendientes prendida (y la suscripción al día), le pide a
/// <see cref="RingPendingAlarmHandler"/> que la haga sonar si le toca. Las reglas están en <c>PendingAlarmSchedule</c>.
/// </summary>
internal class PendingAlarmWorker(IServiceScopeFactory scopeFactory, ILogger<PendingAlarmWorker> logger) : BackgroundService
{
    private static readonly TimeSpan Interval = TimeSpan.FromMinutes(1);

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(Interval);

        while (await timer.WaitForNextTickAsync(stoppingToken))
        {
            try
            {
                await RingAllAsync(stoppingToken);
            }
            catch (Exception ex) when (!stoppingToken.IsCancellationRequested)
            {
                logger.LogError(ex, "Error recorriendo las alarmas de pendientes.");
            }
        }
    }

    internal async Task RingAllAsync(CancellationToken cancellationToken)
    {
        IReadOnlyList<Guid> userIds;
        await using (var scope = scopeFactory.CreateAsyncScope())
            userIds = await scope.ServiceProvider.GetRequiredService<IUserSettingsRepository>().GetUserIdsWithPendingAlarmAsync();

        foreach (var userId in userIds)
        {
            // Un scope por usuario: lo que deja uno que falla en el DbContext no se guarda con el siguiente.
            await using var scope = scopeFactory.CreateAsyncScope();
            using var userScope = scope.ServiceProvider.GetRequiredService<ICurrentUserService>().BeginUserScope(userId);

            try
            {
                await scope.ServiceProvider.GetRequiredService<IMediator>().Send(new RingPendingAlarmRequest(), cancellationToken);
            }
            catch (Exception ex) when (!cancellationToken.IsCancellationRequested)
            {
                logger.LogError(ex, "Error con la alarma de pendientes del usuario {UserId}.", userId);
            }
        }
    }
}
