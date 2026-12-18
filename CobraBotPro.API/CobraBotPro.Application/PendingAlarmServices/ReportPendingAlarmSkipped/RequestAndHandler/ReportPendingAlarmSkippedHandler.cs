using CobraBotPro.Application.PendingAlarmServices.Common;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.PendingAlarmServices.ReportPendingAlarmSkipped.RequestAndHandler;

public class ReportPendingAlarmSkippedHandler(IUserSettingsRepository repository, IUnitOfWork unitOfWork, TimeProvider timeProvider)
    : IRequestHandler<ReportPendingAlarmSkippedRequest>
{
    public async Task Handle(ReportPendingAlarmSkippedRequest request, CancellationToken cancellationToken)
    {
        var settings = await repository.GetByUserIdAsync() ?? await repository.CreateAsync(UserSettings.CreateDefault());
        settings.SetPendingAlarmSkipped(PendingAlarmSchedule.LocalToday(settings, timeProvider.GetUtcNow().UtcDateTime), request.Skipped);
        await unitOfWork.SaveChangesAsync();
    }
}
