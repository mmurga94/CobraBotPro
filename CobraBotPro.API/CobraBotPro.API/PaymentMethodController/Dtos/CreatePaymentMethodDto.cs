using CobraBotPro.Domain.Enums;

namespace CobraBotPro.API.PaymentMethodController.Dtos;

public class CreatePaymentMethodDto
{
    public required string Name { get; init; }
    public required PaymentMethodType Type { get; init; }
}
