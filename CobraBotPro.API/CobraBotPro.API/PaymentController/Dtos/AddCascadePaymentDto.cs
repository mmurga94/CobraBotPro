namespace CobraBotPro.API.PaymentController.Dtos;

public class AddCascadePaymentDto
{
    public required int DebtorId { get; init; }
    public required decimal TotalAmount { get; init; }
    public string? Description { get; init; }
}