namespace CobraBotPro.Application.BudgetServices.GetBudgets.Models;

public class GetBudgetsResponse
{
    public int Id { get; init; }
    public int CategoryId { get; init; }
    public decimal Amount { get; init; }
    public string CategoryName { get; init; } = string.Empty;
    public string CategoryColor { get; init; } = string.Empty;
    public string CategoryIcon { get; init; } = "pricetag";
}
