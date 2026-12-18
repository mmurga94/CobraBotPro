using CobraBotPro.Application.Common;
using MediatR;

namespace CobraBotPro.Application.DeviceServices.RegisterDevice.RequestAndHandler;

public class RegisterDeviceRequest : IRequest<CommandResponse<Unit>>
{
    public string Token { get; init; } = string.Empty;
    public string Platform { get; init; } = string.Empty;

    /// <summary>El teléfono hace sonar la alarma de pendientes por su cuenta (ver <c>DeviceToken.HasOwnAlarm</c>).</summary>
    public bool HasOwnAlarm { get; init; }
}
