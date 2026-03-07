namespace CobraBotPro.API.PaymentController.Dtos;

public class AddDirectPaymentDto
{
    public required int DebtorId { get; init; }
    public required int AccountsReceivableId { get; init; }
    public required decimal Amount { get; init; }
    public string? Description { get; init; }
}