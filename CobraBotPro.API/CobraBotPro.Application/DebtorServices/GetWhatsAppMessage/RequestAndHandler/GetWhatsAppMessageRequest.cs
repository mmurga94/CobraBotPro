using CobraBotPro.Application.DebtorServices.GetWhatsAppMessage.Models;
using MediatR;

namespace CobraBotPro.Application.DebtorServices.GetWhatsAppMessage.RequestAndHandler;

public record GetWhatsAppMessageRequest : IRequest<GetWhatsAppMessageResponse>
{
    public int DebtorId { get; init; }
    public DateOnly? DueDate { get; init; }
}
