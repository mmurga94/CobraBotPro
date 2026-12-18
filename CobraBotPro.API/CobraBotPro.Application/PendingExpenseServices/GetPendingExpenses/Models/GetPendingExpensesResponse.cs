namespace CobraBotPro.Application.PendingExpenseServices.GetPendingExpenses.Models;

public class GetPendingExpensesResponse
{
    public int Id { get; init; }
    public string Description { get; init; } = string.Empty;
    public decimal Amount { get; init; }
    public DateTime Date { get; init; }
    /// <summary>La hora de la operación ("14:32:00"), si el correo la dice.</summary>
    public TimeOnly? Time { get; init; }
    /// <summary>Si se guardó el correo: se ve con GET /pending-expenses/{id}/email.</summary>
    public bool HasEmail { get; init; }
    public string Currency { get; init; } = string.Empty;
    public string? Detail { get; init; }
    public bool IsDuplicate { get; init; }
    public string Source { get; init; } = string.Empty;
    public int? SuggestedCategoryId { get; init; }
    public string? SuggestedCategoryName { get; init; }
    public string? SuggestedCategoryColor { get; init; }
    public string? SuggestedCategoryIcon { get; init; }
    public int? PaymentMethodId { get; init; }
}
