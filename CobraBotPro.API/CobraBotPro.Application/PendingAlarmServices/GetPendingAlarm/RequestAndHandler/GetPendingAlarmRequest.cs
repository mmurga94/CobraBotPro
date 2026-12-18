using CobraBotPro.Application.PendingAlarmServices.GetPendingAlarm.Models;
using MediatR;

namespace CobraBotPro.Application.PendingAlarmServices.GetPendingAlarm.RequestAndHandler;

public class GetPendingAlarmRequest : IRequest<GetPendingAlarmResponse>;
