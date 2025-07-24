using CobraBotPro.Application.PaymentServices.GetPaymentApplicationsByPayment.Models;
using MediatR;

namespace CobraBotPro.Application.PaymentServices.GetPaymentApplicationsByPayment.RequestAndHandler;

public class GetPaymentApplicationsByPaymentRequest : IRequest<GetPaymentApplicationsByPaymentResponse>
{
    public int PaymentId { get; set; }
}