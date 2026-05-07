namespace CobraBotPro.API.ExpenseCategoryController.Dtos;

public class UpdateExpenseCategoryDto
{
    public required int Id { get; init; }
    public required string Name { get; init; }
    public string? Color { get; init; }
    public string? Icon { get; init; }
    public int? SuperCategoryId { get; init; }
    public bool UseAi { get; init; }
    public List<string>? AvailableIcons { get; init; }
}
