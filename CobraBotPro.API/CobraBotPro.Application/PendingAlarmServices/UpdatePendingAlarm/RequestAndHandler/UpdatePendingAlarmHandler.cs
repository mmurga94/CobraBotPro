using System.Globalization;
using CobraBotPro.Application.Common;
using CobraBotPro.Application.Enums;
using CobraBotPro.Application.PendingAlarmServices.Common;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.PendingAlarmServices.UpdatePendingAlarm.RequestAndHandler;

public class UpdatePendingAlarmHandler(IUserSettingsRepository repository, IUnitOfWork unitOfWork)
    : IRequestHandler<UpdatePendingAlarmRequest, CommandResponse<Unit>>
{
    public async Task<CommandResponse<Unit>> Handle(UpdatePendingAlarmRequest request, CancellationToken cancellationToken)
    {
        if (!TimeOnly.TryParseExact(request.Time, "HH:mm", CultureInfo.InvariantCulture, DateTimeStyles.None, out var time))
            return CommandResponse.Failure<Unit>("La hora tiene que ser HH:mm.", ErrorType.BadRequest);

        if (!PendingAlarmSchedule.IsKnownTimeZone(request.TimeZone))
            return CommandResponse.Failure<Unit>("Zona horaria desconocida.", ErrorType.BadRequest);

        var settings = await repository.GetByUserIdAsync() ?? await repository.CreateAsync(UserSettings.CreateDefault());
        settings.SetPendingAlarm(request.Enabled, time, request.TimeZone);
        await unitOfWork.SaveChangesAsync();

        return CommandResponse.Success(Unit.Value);
    }
}
