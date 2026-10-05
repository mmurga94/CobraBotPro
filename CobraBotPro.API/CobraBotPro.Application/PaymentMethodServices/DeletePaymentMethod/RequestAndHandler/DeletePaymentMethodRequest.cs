using CobraBotPro.Application.Common;
using MediatR;

namespace CobraBotPro.Application.PaymentMethodServices.DeletePaymentMethod.RequestAndHandler;

public class DeletePaymentMethodRequest : IRequest<CommandResponse<Unit>>
{
    public int PaymentMethodId { get; init; }
}
