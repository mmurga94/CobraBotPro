using CobraBotPro.Application.EmailForwardingServices.GetEmailForwarding.Models;
using MediatR;

namespace CobraBotPro.Application.EmailForwardingServices.GetEmailForwarding.RequestAndHandler;

/// <summary>La dirección de reenvío del usuario y en qué paso de la configuración está.</summary>
public class GetEmailForwardingRequest : IRequest<EmailForwardingResponse>;
