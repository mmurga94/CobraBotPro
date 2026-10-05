using CobraBotPro.Application.ExpenseServices.Common;

namespace CobraBotPro.Application.ExpenseServices.ExtractExpensesFromImage.Models;

public class ExtractedExpenseItemResponse
{
    public string Description { get; init; } = string.Empty;
    public decimal Amount { get; init; }
    public DateTime Date { get; init; }
    public string Currency { get; init; } = "PEN";
    public bool IsDuplicate { get; init; }
    public PosibleDuplicateItemModel? PosibleDuplicateExpense { get; init; }
    public int? AutoCategoryId { get; init; }
    public string? AutoCategoryName { get; init; }
    public string? AutoCategoryColor { get; init; }
    public string? AutoCategoryIcon { get; init; }
}
