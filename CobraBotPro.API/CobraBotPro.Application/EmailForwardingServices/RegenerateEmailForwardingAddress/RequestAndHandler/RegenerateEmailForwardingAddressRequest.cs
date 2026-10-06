using CobraBotPro.Application.EmailForwardingServices.GetEmailForwarding.Models;
using MediatR;

namespace CobraBotPro.Application.EmailForwardingServices.RegenerateEmailForwardingAddress.RequestAndHandler;

/// <summary>
/// Cambia la dirección por una nueva, p. ej. si el usuario cree que alguien más la conoce. La anterior
/// deja de recibir correos en el acto.
/// </summary>
public class RegenerateEmailForwardingAddressRequest : IRequest<EmailForwardingResponse>;
