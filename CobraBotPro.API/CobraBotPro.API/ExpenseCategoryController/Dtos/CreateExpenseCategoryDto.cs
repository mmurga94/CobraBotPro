namespace CobraBotPro.API.ExpenseCategoryController.Dtos;

public class CreateExpenseCategoryDto
{
    public required string Name { get; init; }
    public int? SuperCategoryId { get; init; }
    public required List<string> AvailableIcons { get; init; }
}
