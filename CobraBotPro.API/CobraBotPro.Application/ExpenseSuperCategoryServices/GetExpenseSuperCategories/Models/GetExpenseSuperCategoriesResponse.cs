namespace CobraBotPro.Application.ExpenseSuperCategoryServices.GetExpenseSuperCategories.Models;

public class GetExpenseSuperCategoriesResponse
{
    public int Id { get; init; }
    public string Name { get; init; } = string.Empty;
    public string Color { get; init; } = string.Empty;
    public string Icon { get; init; } = "pricetag";
    public IEnumerable<CategorySummary> Categories { get; init; } = [];

    public class CategorySummary
    {
        public int Id { get; init; }
        public string Name { get; init; } = string.Empty;
        public string Color { get; init; } = string.Empty;
        public string Icon { get; init; } = "pricetag";
    }
}
