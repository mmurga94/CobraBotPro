namespace CobraBotPro.Application.BudgetServices.BudgetTransfers.Models;

public class BudgetTransferResponse
{
    public int Id { get; init; }
    /// <summary>Primer día del mes al que aplica.</summary>
    public DateOnly Month { get; init; }
    public int FromBudgetId { get; init; }
    public string FromName { get; init; } = string.Empty;
    public int ToBudgetId { get; init; }
    public string ToName { get; init; } = string.Empty;
    public decimal Amount { get; init; }
    public DateTime CreatedAt { get; init; }
}

public class CreateBudgetTransferResponse
{
    public int Id { get; init; }
}
