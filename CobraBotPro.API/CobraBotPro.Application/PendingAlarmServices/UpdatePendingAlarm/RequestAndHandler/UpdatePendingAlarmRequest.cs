using CobraBotPro.Application.Common;
using MediatR;

namespace CobraBotPro.Application.PendingAlarmServices.UpdatePendingAlarm.RequestAndHandler;

public class UpdatePendingAlarmRequest : IRequest<CommandResponse<Unit>>
{
    public bool Enabled { get; init; }

    /// <summary>"HH:mm", hora del teléfono.</summary>
    public string Time { get; init; } = string.Empty;

    /// <summary>Zona horaria IANA del teléfono, como "America/Lima".</summary>
    public string TimeZone { get; init; } = string.Empty;
}
