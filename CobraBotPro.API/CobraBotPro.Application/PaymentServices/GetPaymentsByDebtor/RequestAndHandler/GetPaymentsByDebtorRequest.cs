using CobraBotPro.Application.PaymentServices.GetPaymentsByDebtor.Models;
using MediatR;

namespace CobraBotPro.Application.PaymentServices.GetPaymentsByDebtor.RequestAndHandler;

public class GetPaymentsByDebtorRequest : IRequest<GetPaymentsByDebtorResponse>
{
    public int DebtorId { get; set; }
}