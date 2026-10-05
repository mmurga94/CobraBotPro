using CobraBotPro.Domain.Common;

namespace CobraBotPro.Domain.Entities;

/// <summary>
/// Gasto frecuente pre-guardado (p. ej. "Taxi" en Transporte, en efectivo). Al registrar un gasto
/// desde la plantilla se completan la descripción, la categoría y el medio de pago, y el usuario
/// solo ingresa el monto.
/// </summary>
public class ExpenseTemplate : IHasUserId
{
    private ExpenseTemplate() { }

    public int Id { get; private set; }

    public Guid UserId { get; set; }

    public string Description { get; private set; } = string.Empty;

    public int? CategoryId { get; private set; }

    public ExpenseCategory? Category { get; set; }

    public int? PaymentMethodId { get; private set; }

    public PaymentMethod? PaymentMethod { get; set; }

    public static ExpenseTemplate Create(string description, int? categoryId, int? paymentMethodId = null)
        => new() { Description = description, CategoryId = categoryId, PaymentMethodId = paymentMethodId };
}
