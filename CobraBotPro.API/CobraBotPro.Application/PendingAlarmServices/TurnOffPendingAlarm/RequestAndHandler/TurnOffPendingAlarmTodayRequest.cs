using CobraBotPro.Application.Common;
using MediatR;

namespace CobraBotPro.Application.PendingAlarmServices.TurnOffPendingAlarm.RequestAndHandler;

/// <summary>
/// "Apagar por hoy": la alarma no vuelve a sonar hasta mañana. Los consumos siguen pendientes.
/// Desde la app va con la sesión; desde el botón de la alarma de Android, sin abrir la app, con el
/// <see cref="Token"/> que trajo la alarma (dice de quién es y de qué día).
/// </summary>
public class TurnOffPendingAlarmTodayRequest : IRequest<CommandResponse<Unit>>
{
    public string? Token { get; init; }
}
