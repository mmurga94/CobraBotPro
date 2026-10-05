namespace CobraBotPro.API.ExpenseAnalystController.Dtos;

public class AskExpenseAnalystDto
{
    public required IReadOnlyList<AnalystMessageDto> Messages { get; init; }
}

public class AnalystMessageDto
{
    /// <summary>"user" o "assistant".</summary>
    public required string Role { get; init; }
    public required string Content { get; init; }
}
