using CobraBotPro.Application.Common;
using CobraBotPro.Application.Enums;
using CobraBotPro.Application.PendingAlarmServices.Common;
using CobraBotPro.Application.Services;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.PendingAlarmServices.TurnOffPendingAlarm.RequestAndHandler;

public class TurnOffPendingAlarmTodayHandler(
    IUserSettingsRepository repository,
    IUnitOfWork unitOfWork,
    IPendingAlarmTokenService tokenService,
    ICurrentUserService currentUserService,
    TimeProvider timeProvider)
    : IRequestHandler<TurnOffPendingAlarmTodayRequest, CommandResponse<Unit>>
{
    public async Task<CommandResponse<Unit>> Handle(TurnOffPendingAlarmTodayRequest request, CancellationToken cancellationToken)
    {
        if (request.Token is null)
        {
            await TurnOffAsync(day: null);
            return CommandResponse.Success(Unit.Value);
        }

        if (tokenService.Validate(request.Token) is not { } alarm)
            return CommandResponse.Failure<Unit>("La alarma no es válida.", ErrorType.BadRequest);

        using (currentUserService.BeginUserScope(alarm.UserId))
            await TurnOffAsync(alarm.Day);

        return CommandResponse.Success(Unit.Value);
    }

    private async Task TurnOffAsync(DateOnly? day)
    {
        var settings = await repository.GetByUserIdAsync() ?? await repository.CreateAsync(UserSettings.CreateDefault());
        settings.TurnOffPendingAlarmOn(day ?? PendingAlarmSchedule.LocalToday(settings, timeProvider.GetUtcNow().UtcDateTime));
        await unitOfWork.SaveChangesAsync();
    }
}
