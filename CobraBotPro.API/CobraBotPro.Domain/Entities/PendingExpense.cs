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
    /// Id del correo (su Message-ID). Junto con UserId forma el índice único que da idempotencia:
    /// el mismo correo puede llegar más de una vez.
    /// </summary>
    public string ExternalId { get; private set; } = string.Empty;

    public string Description { get; private set; } = string.Empty;

    public decimal Amount { get; private set; }

    public DateTime Date { get; private set; }

    /// <summary>La hora de la operación (hora de Lima), si el correo la dice.</summary>
    public TimeOnly? Time { get; private set; }

    /// <summary>El correo original, solo para crearlo: no se carga con el pendiente (se pide aparte).</summary>
    public PendingExpenseEmail? Email { get; private set; }

    public Currency Currency { get; private set; } = Currency.PEN;

    public int? SuggestedCategoryId { get; private set; }

    public ExpenseCategory? SuggestedCategory { get; set; }

    /// <summary>La tarjeta o billetera con que se pagó, si el correo lo dice.</summary>
    public int? PaymentMethodId { get; private set; }

    public PaymentMethod? PaymentMethod { get; set; }

    /// <summary>
    /// Ya no se llena al ingerir el correo (antes llevaba el banco y el asunto): el detalle queda vacío
    /// para que lo escriba el usuario al revisarlo.
    /// </summary>
    public string? Detail { get; private set; }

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
        PendingExpenseSource source = PendingExpenseSource.Email,
        PaymentMethod? paymentMethod = null,
        TimeOnly? time = null,
        PendingExpenseEmail? email = null)
        => new()
        {
            ExternalId = externalId,
            Description = description,
            Amount = amount,
            Date = date,
            Time = time,
            Email = email,
            Currency = currency,
            SuggestedCategoryId = suggestedCategoryId,
            // Por navegación y no por id: puede ser un medio de pago recién creado en esta misma
            // ingesta, que todavía no tiene id. EF completa la FK al guardar.
            PaymentMethod = paymentMethod,
            Detail = detail,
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
