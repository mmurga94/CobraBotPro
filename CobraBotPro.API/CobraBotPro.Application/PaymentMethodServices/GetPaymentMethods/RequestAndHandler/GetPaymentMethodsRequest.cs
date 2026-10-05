using CobraBotPro.Application.PaymentMethodServices.GetPaymentMethods.Models;
using MediatR;

namespace CobraBotPro.Application.PaymentMethodServices.GetPaymentMethods.RequestAndHandler;

public class GetPaymentMethodsRequest : IRequest<IEnumerable<GetPaymentMethodsResponse>>
{
}
