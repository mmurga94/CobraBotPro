using CobraBotPro.Application.Common;
using CobraBotPro.Domain.Enums;
using MediatR;

namespace CobraBotPro.Application.PaymentMethodServices.UpdatePaymentMethod.RequestAndHandler;

public class UpdatePaymentMethodRequest : IRequest<CommandResponse<Unit>>
{
    public int Id { get; init; }
    public string Name { get; init; } = string.Empty;
    public PaymentMethodType Type { get; init; }
}
