using MediatR;

namespace CobraBotPro.Application.PendingAlarmServices.ReportPendingAlarmSkipped.RequestAndHandler;

/// <summary>
/// Un iPhone con alarma propia se salta la de hoy (en las 2 horas antes vio todo en cero), o la vuelve a poner
/// (llegó un consumo y lo vio). Con la de hoy saltada, si a la hora de la alarma igual hay pendientes, el servidor
/// le manda un aviso.
/// </summary>
public class ReportPendingAlarmSkippedRequest : IRequest
{
    public bool Skipped { get; init; }
}
