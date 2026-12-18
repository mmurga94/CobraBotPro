using CobraBotPro.Application.PendingAlarmServices.Common;
using CobraBotPro.Application.PendingAlarmServices.GetPendingAlarm.Models;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.PendingAlarmServices.GetPendingAlarm.RequestAndHandler;

public class GetPendingAlarmHandler(IUserSettingsRepository repository, TimeProvider timeProvider)
    : IRequestHandler<GetPendingAlarmRequest, GetPendingAlarmResponse>
{
    public async Task<GetPendingAlarmResponse> Handle(GetPendingAlarmRequest request, CancellationToken cancellationToken)
    {
        var settings = await repository.GetByUserIdAsync() ?? await repository.CreateAsync(UserSettings.CreateDefault());
        var today = PendingAlarmSchedule.LocalToday(settings, timeProvider.GetUtcNow().UtcDateTime);

        return new GetPendingAlarmResponse
        {
            Enabled = settings.PendingAlarmEnabled,
            Time = settings.PendingAlarmTime.ToString("HH:mm"),
            TimeZone = settings.TimeZone,
            OffToday = settings.PendingAlarmOffOn == today,
        };
    }
}
