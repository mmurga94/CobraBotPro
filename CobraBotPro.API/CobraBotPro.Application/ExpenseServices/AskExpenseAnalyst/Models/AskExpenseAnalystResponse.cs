namespace CobraBotPro.Application.ExpenseServices.AskExpenseAnalyst.Models;

public class AskExpenseAnalystResponse
{
    /// <summary>"pending" (sigue pensando: la app vuelve a preguntar), "done" o "failed".</summary>
    public string Status { get; init; } = string.Empty;

    public string? Answer { get; init; }
}
