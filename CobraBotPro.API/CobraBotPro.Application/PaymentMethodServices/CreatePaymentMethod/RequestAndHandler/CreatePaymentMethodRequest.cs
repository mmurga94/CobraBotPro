using CobraBotPro.Application.Common;
using CobraBotPro.Application.PaymentMethodServices.CreatePaymentMethod.Models;
using CobraBotPro.Domain.Enums;
using MediatR;

namespace CobraBotPro.Application.PaymentMethodServices.CreatePaymentMethod.RequestAndHandler;

public class CreatePaymentMethodRequest : IRequest<CommandResponse<CreatePaymentMethodResponse>>
{
    public string Name { get; init; } = string.Empty;
    public PaymentMethodType Type { get; init; }
}
