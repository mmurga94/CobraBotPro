namespace CobraBotPro.API.ExpenseAnalystController.Dtos;

public class AskExpenseAnalystDto
{
    /// <summary>Id de la pregunta, generado por la app: con el mismo id se recupera la misma respuesta.</summary>
    public required string RequestId { get; init; }
    public required IReadOnlyList<AnalystMessageDto> Messages { get; init; }
}

public class AnalystMessageDto
{
    /// <summary>"user" o "assistant".</summary>
    public required string Role { get; init; }
    public required string Content { get; init; }
}
