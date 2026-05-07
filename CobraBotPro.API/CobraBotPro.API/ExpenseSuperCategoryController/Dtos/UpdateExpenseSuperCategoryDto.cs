namespace CobraBotPro.API.ExpenseSuperCategoryController.Dtos;

public class UpdateExpenseSuperCategoryDto
{
    public required int Id { get; init; }
    public required string Name { get; init; }
    public required string Color { get; init; }
    public required string Icon { get; init; }
}
