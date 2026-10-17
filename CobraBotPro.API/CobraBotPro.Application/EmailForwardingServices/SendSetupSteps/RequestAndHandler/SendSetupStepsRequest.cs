using MediatR;

namespace CobraBotPro.Application.EmailForwardingServices.SendSetupSteps.RequestAndHandler;

/// <summary>
/// Le manda al usuario el correo con los pasos para conectar Gmail, con su dirección de Cerdito: Gmail se configura
/// en la computadora, y ahí lo abre.
/// </summary>
public class SendSetupStepsRequest : IRequest
{
    /// <summary>El correo del login, que sale del token: el correo trae la dirección, así que va solo al propio usuario.</summary>
    public required string To { get; init; }
}
