using CobraBotPro.Domain.Common;

namespace CobraBotPro.Domain.Entities;

/// <summary>
/// Ingreso del usuario (sueldo, un pago esporádico, etc.), en moneda local para compararlo directo con
/// los gastos. Sin categoría a propósito: la app sugiere los ingresos que se repiten (el sueldo de
/// cada mes) a partir del historial, sin pedirle al usuario que los clasifique.
/// </summary>
public class Income : IHasUserId
{
    private Income() { }

    public int Id { get; private set; }

    public Guid UserId { get; set; }

    public string Description { get; private set; } = string.Empty;

    public decimal Amount { get; private set; }

    public DateTime Date { get; private set; }

    public static Income Create(string description, decimal amount, DateTime date)
        => new() { Description = description, Amount = amount, Date = date };

    public void Update(string description, decimal amount, DateTime date)
    {
        Description = description;
        Amount = amount;
        Date = date;
    }
}
