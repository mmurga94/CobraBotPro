using CobraBotPro.Application.Common;
using CobraBotPro.Application.PaymentServices.AddCascadePayment.Models;
using MediatR;

namespace CobraBotPro.Application.PaymentServices.AddCascadePayment.RequestAndHandler;

public record AddCascadePaymentRequest : IRequest<CommandResponse<AddCascadePaymentResponse>>
{
    public required int DebtorId { get; init; }
    public required decimal TotalAmount { get; init; }
    public string? Description { get; init; }
}