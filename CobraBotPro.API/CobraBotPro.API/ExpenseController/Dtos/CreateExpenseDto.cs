namespace CobraBotPro.API.ExpenseController.Dtos;

public class CreateExpenseDto
{
    public required decimal Amount { get; init; }
    public required string Description { get; init; }
    public required DateTime Date { get; init; }
    public int? CategoryId { get; init; }
    public int? PaymentMethodId { get; init; }
    public string Currency { get; init; } = "PEN";
    public string? Detail { get; init; }
    public IEnumerable<int>? TagIds { get; init; }
}
