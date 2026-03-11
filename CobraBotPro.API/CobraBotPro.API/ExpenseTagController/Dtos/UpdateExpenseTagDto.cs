namespace CobraBotPro.API.ExpenseTagController.Dtos;

public class UpdateExpenseTagDto
{
    public required int Id { get; init; }
    public required string Name { get; init; }
    public required string Color { get; init; }
}
