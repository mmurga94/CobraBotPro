namespace CobraBotPro.API.ExpenseCategoryController.Dtos;

public class UpdateExpenseCategoryDto
{
    public required int Id { get; init; }
    public required string Name { get; init; }
    public required string Color { get; init; }
    public required string Icon { get; init; }
    public int? SuperCategoryId { get; init; }
}
