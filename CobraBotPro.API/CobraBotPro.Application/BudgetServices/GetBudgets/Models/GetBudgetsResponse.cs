namespace CobraBotPro.Application.BudgetServices.GetBudgets.Models;

public class GetBudgetsResponse
{
    public int Id { get; init; }
    public int? CategoryId { get; init; }
    public int? SuperCategoryId { get; init; }
    public decimal Amount { get; init; }
    public string? CategoryName { get; init; }
    public string? CategoryColor { get; init; }
    public string? CategoryIcon { get; init; }
    public string? SuperCategoryName { get; init; }
    public string? SuperCategoryColor { get; init; }
    public string? SuperCategoryIcon { get; init; }
}
