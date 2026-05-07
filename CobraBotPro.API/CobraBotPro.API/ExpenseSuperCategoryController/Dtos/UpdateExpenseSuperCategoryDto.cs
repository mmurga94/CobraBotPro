namespace CobraBotPro.API.ExpenseSuperCategoryController.Dtos;

public class UpdateExpenseSuperCategoryDto
{
    public required int Id { get; init; }
    public required string Name { get; init; }
    public string? Color { get; init; }
    public string? Icon { get; init; }
    public bool UseAi { get; init; }
    public List<string>? AvailableIcons { get; init; }
}
