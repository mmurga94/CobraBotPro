using MediatR;

namespace CobraBotPro.Application.PendingAlarmServices.RingPendingAlarm.RequestAndHandler;

/// <summary>
/// Hace sonar la alarma del usuario actual si le toca y tiene consumos pendientes. La manda el worker
/// (<c>PendingAlarmWorker</c>) una vez por minuto por cada usuario con la alarma prendida.
/// </summary>
public class RingPendingAlarmRequest : IRequest;
