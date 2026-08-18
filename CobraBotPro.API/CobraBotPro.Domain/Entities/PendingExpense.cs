using CobraBotPro.Domain.Common;
using CobraBotPro.Domain.Enums;

namespace CobraBotPro.Domain.Entities;

/// <summary>
/// Gasto detectado automáticamente (hoy, desde un correo del banco) que espera a que el usuario
/// lo categorice y confirme. Es el "staging" entre la ingesta y la tabla Expenses.
/// </summary>
public class PendingExpense : IHasUserId
{
    private PendingExpense() { }

    public int Id { get; private set; }

    public Guid UserId { get; set; }

    public PendingExpenseSource Source { get; private set; } = PendingExpenseSource.Email;

    /// <summary>
    /// Id del mensaje de Gmail. Junto con UserId forma el índice único que da idempotencia
    /// ante los reintentos de Pub/Sub.
    /// </summary>
    public string ExternalId { get; private set; } = string.Empty;

    public string Description { get; private set; } = string.Empty;

    public decimal Amount { get; private set; }

    public DateTime Date { get; private set; }

    public Currency Currency { get; private set; } = Currency.PEN;

    public int? SuggestedCategoryId { get; private set; }

    public ExpenseCategory? SuggestedCategory { get; set; }

    /// <summary>
    /// Fragmento del correo original, para que el usuario pueda verificar de dónde salió el monto.
    /// </summary>
    public string? Detail { get; private set; }

    /// <summary>
    /// True si ya existe un Expense con el mismo monto y fecha cercana (p. ej. porque el usuario
    /// además subió la foto del estado de cuenta).
    /// </summary>
    public bool IsDuplicate { get; private set; }

    public PendingExpenseStatus Status { get; private set; } = PendingExpenseStatus.Pending;

    public DateTime CreatedAt { get; private set; }

    public int? ExpenseId { get; private set; }

    public static PendingExpense Create(
        string externalId,
        string description,
        decimal amount,
        DateTime date,
        Currency currency,
        int? suggestedCategoryId = null,
        string? detail = null,
        bool isDuplicate = false,
        PendingExpenseSource source = PendingExpenseSource.Email)
        => new()
        {
            ExternalId = externalId,
            Description = description,
            Amount = amount,
            Date = date,
            Currency = currency,
            SuggestedCategoryId = suggestedCategoryId,
            Detail = detail,
            IsDuplicate = isDuplicate,
            Source = source,
            Status = PendingExpenseStatus.Pending,
            CreatedAt = DateTime.UtcNow,
        };

    public void Confirm(int expenseId)
    {
        Status = PendingExpenseStatus.Confirmed;
        ExpenseId = expenseId;
    }

    public void Discard() => Status = PendingExpenseStatus.Discarded;
}
