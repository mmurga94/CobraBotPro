using CobraBotPro.Application.PendingAlarmServices.Common;
using CobraBotPro.Application.Services;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.PendingAlarmServices.RingPendingAlarm.RequestAndHandler;

public class RingPendingAlarmHandler(
    IUserSettingsRepository settingsRepository,
    IPendingExpenseRepository pendingExpenseRepository,
    IDeviceTokenRepository deviceTokenRepository,
    IPushNotificationService pushNotificationService,
    IPendingAlarmTokenService tokenService,
    ICurrentUserService currentUserService,
    IUnitOfWork unitOfWork,
    TimeProvider timeProvider) : IRequestHandler<RingPendingAlarmRequest>
{
    public async Task Handle(RingPendingAlarmRequest request, CancellationToken cancellationToken)
    {
        var settings = await settingsRepository.GetByUserIdAsync();
        if (settings is null) return;

        var now = timeProvider.GetUtcNow().UtcDateTime;
        if (PendingAlarmSchedule.Due(settings, now) is not { } ring) return;

        var pendingCount = await pendingExpenseRepository.CountPendingAsync();
        if (pendingCount == 0) return;

        // Los iPhone con alarma propia la hacen sonar ellos. Solo reciben un aviso, el primero del día, si hoy se la
        // saltaron (habían visto todo en cero) y después llegó un consumo.
        var devices = (await deviceTokenRepository.GetForCurrentUserAsync())
            .Where(d => !d.HasOwnAlarm || (ring.FirstOfTheDay && settings.PendingAlarmSkippedOn == ring.Today))
            .ToList();
        if (devices.Count == 0) return;

        var title = pendingCount == 1 ? "Tienes 1 consumo sin registrar" : $"Tienes {pendingCount} consumos sin registrar";
        await pushNotificationService.SendPendingAlarmAsync(
            devices,
            new PendingAlarmPush(
                title,
                "Revísalos ahora para que no se te pase ninguno.",
                tokenService.Create(currentUserService.GetCurrentUserId(), ring.Today)),
            cancellationToken);

        settings.MarkPendingAlarmRung(now);
        await unitOfWork.SaveChangesAsync();
    }
}
