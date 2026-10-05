using CobraBotPro.Domain.Enums;

namespace CobraBotPro.Application.PaymentMethodServices.GetPaymentMethods.Models;

public class GetPaymentMethodsResponse
{
    public int Id { get; init; }
    public string Name { get; init; } = string.Empty;
    public PaymentMethodType Type { get; init; }
}
