namespace CobraBotPro.API.ExpenseCategoryController.Dtos;

public class CreateExpenseCategoryDto
{
    public required string Name { get; init; }
    public required string Color { get; init; }
    public required string Icon { get; init; }
}
