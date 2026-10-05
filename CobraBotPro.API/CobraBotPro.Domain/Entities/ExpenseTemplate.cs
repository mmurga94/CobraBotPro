using CobraBotPro.Domain.Common;

namespace CobraBotPro.Domain.Entities;

/// <summary>
/// Gasto frecuente pre-guardado (p. ej. "Taxi" en Transporte). Al registrar un gasto desde la
/// plantilla se completan la descripción y la categoría, y el usuario solo ingresa el monto.
/// </summary>
public class ExpenseTemplate : IHasUserId
{
    private ExpenseTemplate() { }

    public int Id { get; private set; }

    public Guid UserId { get; set; }

    public string Description { get; private set; } = string.Empty;

    public int? CategoryId { get; private set; }

    public ExpenseCategory? Category { get; set; }

    public static ExpenseTemplate Create(string description, int? categoryId)
        => new() { Description = description, CategoryId = categoryId };
}
