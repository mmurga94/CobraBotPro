using CobraBotPro.Application.ExpenseServices.Common;

namespace CobraBotPro.Application.PendingExpenseServices.GetPendingExpenses.Models;

public class GetPendingExpensesResponse
{
    public int Id { get; init; }
    public string Description { get; init; } = string.Empty;
    public decimal Amount { get; init; }
    public DateTime Date { get; init; }
    public string Currency { get; init; } = string.Empty;
    public string? Detail { get; init; }
    public bool IsDuplicate { get; init; }
    public PosibleDuplicateItemModel? PosibleDuplicateExpense { get; init; }
    public string Source { get; init; } = string.Empty;
    public int? SuggestedCategoryId { get; init; }
    public string? SuggestedCategoryName { get; init; }
    public string? SuggestedCategoryColor { get; init; }
    public string? SuggestedCategoryIcon { get; init; }
    public int? PaymentMethodId { get; init; }
}
