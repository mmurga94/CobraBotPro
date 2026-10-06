using CobraBotPro.Application.Services;
using MediatR;

namespace CobraBotPro.Application.EmailForwardingServices.IngestForwardedEmail.RequestAndHandler;

/// <summary>
/// Procesa un correo que llegó a la dirección de reenvío del usuario actual y devuelve cuántos gastos
/// pendientes creó. Lo dispara el webhook del Worker de Cloudflare.
/// </summary>
public class IngestForwardedEmailRequest : IRequest<int>
{
    public required EmailMessage Message { get; init; }
}
