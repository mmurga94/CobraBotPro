namespace CobraBotPro.Application.ExpenseServices.GetExpenseTags.Models;

public class GetExpenseTagsResponse
{
    public int Id { get; init; }
    public string Name { get; init; } = string.Empty;
    public string Color { get; init; } = string.Empty;
}
