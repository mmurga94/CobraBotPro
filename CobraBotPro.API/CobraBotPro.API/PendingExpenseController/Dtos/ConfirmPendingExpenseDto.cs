namespace CobraBotPro.API.PendingExpenseController.Dtos;

public class ConfirmPendingExpenseDto
{
    public int? CategoryId { get; init; }
    public IEnumerable<int>? TagIds { get; init; }
    public decimal? Amount { get; init; }
    public string? Description { get; init; }
    public DateTime? Date { get; init; }
    public string? Detail { get; init; }
    public int? PaymentMethodId { get; init; }
}
