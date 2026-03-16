namespace CobraBotPro.Application.ExpenseServices.ExtractExpensesFromImage.Models;

public class ExtractedExpenseItemResponse
{
    public string Description { get; init; } = string.Empty;
    public decimal Amount { get; init; }
    public DateTime Date { get; init; }
    public string Currency { get; init; } = "PEN";
    public bool IsDuplicate { get; init; }
}
