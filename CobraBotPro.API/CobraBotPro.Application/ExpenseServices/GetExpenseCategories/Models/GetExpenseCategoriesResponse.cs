namespace CobraBotPro.Application.ExpenseServices.GetExpenseCategories.Models;

public class GetExpenseCategoriesResponse
{
    public int Id { get; init; }
    public string Name { get; init; } = string.Empty;
    public string Color { get; init; } = string.Empty;
    public string Icon { get; init; } = "pricetag";
    public int? SuperCategoryId { get; init; }
    public string? SuperCategoryName { get; init; }
    public string? SuperCategoryColor { get; init; }
    public string? SuperCategoryIcon { get; init; }
}
