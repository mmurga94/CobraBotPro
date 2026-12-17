namespace CobraBotPro.API.BudgetController.Dtos;

public class CreateBudgetTransferDto
{
    public int FromBudgetId { get; init; }
    public int ToBudgetId { get; init; }
    public decimal Amount { get; init; }
    /// <summary>Cualquier día del mes ("2026-12-01"); sin valor, el de hoy.</summary>
    public DateOnly? Month { get; init; }
}
