using CobraBotPro.Application.DebtorServices.GetWhatsAppMessage.Models;
using MediatR;

namespace CobraBotPro.Application.DebtorServices.GetWhatsAppMessage.RequestAndHandler;

public record GetWhatsAppMessageRequest : IRequest<GetWhatsAppMessageResponse>
{
    public int DebtorId { get; init; }
    public DateOnly? DueDate { get; init; }

    /// <summary>
    /// Firma "Este mensaje fue enviado con CobraBotPro App." al final. La web la deja; la app mobile (Cerdito) no.
    /// </summary>
    public bool IncludeSignature { get; init; } = true;
}
