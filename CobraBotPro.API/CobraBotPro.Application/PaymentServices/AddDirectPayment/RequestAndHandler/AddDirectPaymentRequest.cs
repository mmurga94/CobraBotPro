using CobraBotPro.Application.Common;
using CobraBotPro.Application.PaymentServices.AddDirectPayment.Models;
using MediatR;

namespace CobraBotPro.Application.PaymentServices.AddDirectPayment.RequestAndHandler;

public record AddDirectPaymentRequest : IRequest<CommandResponse<AddDirectPaymentResponse>>
{
    public required int DebtorId { get; init; }
    public required int AccountsReceivableId { get; init; }
    public required decimal Amount { get; init; }
    public string? Description { get; init; }
}