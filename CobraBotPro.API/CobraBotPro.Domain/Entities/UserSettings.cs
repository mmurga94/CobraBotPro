using CobraBotPro.Domain.Common;
using CobraBotPro.Domain.Enums;

namespace CobraBotPro.Domain.Entities;

public class UserSettings : IHasUserId
{
    private UserSettings() { }

    public int Id { get; private set; }
    public Guid UserId { get; set; }
    public Currency LocalCurrency { get; private set; } = Currency.PEN;

    /// <summary>
    /// Lo que el usuario tenía ahorrado al empezar a contar, en moneda local. Desde
    /// <see cref="SavingsStartDate"/> (incluida) el ahorro total suma sus ingresos y resta sus gastos.
    /// Null si nunca lo configuró.
    /// </summary>
    public decimal? InitialSavings { get; private set; }

    public DateTime? SavingsStartDate { get; private set; }

    public static UserSettings CreateDefault() => new();

    public void UpdateLocalCurrency(Currency currency) => LocalCurrency = currency;

    public void SetInitialSavings(decimal amount, DateTime startDate)
    {
        InitialSavings = amount;
        SavingsStartDate = startDate;
    }
}
