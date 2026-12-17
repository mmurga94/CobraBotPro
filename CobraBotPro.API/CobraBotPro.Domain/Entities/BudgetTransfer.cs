using CobraBotPro.Domain.Common;

namespace CobraBotPro.Domain.Entities;

/// <summary>
/// Plata que se pasa de un presupuesto a otro solo por un mes (p. ej. de Regalos a Comida afuera para cubrir
/// un gasto que no estaba en el plan). Los montos de cada mes no cambian: este mes uno tiene menos y otro más.
/// </summary>
public class BudgetTransfer : IHasUserId
{
    private BudgetTransfer() { }

    public int Id { get; private set; }

    public Guid UserId { get; set; }

    /// <summary>El primer día del mes al que aplica.</summary>
    public DateOnly Month { get; private set; }

    public int FromBudgetId { get; private set; }

    public Budget? FromBudget { get; set; }

    public int ToBudgetId { get; private set; }

    public Budget? ToBudget { get; set; }

    public decimal Amount { get; private set; }

    public DateTime CreatedAt { get; private set; }

    public static BudgetTransfer Create(DateOnly month, int fromBudgetId, int toBudgetId, decimal amount, DateTime createdAt)
        => new()
        {
            Month = new DateOnly(month.Year, month.Month, 1),
            FromBudgetId = fromBudgetId,
            ToBudgetId = toBudgetId,
            Amount = amount,
            CreatedAt = createdAt,
        };
}
