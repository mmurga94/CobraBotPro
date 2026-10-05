namespace CobraBotPro.Application.SavingsServices.GetSavings.Models;

/// <summary>Ahorro total del usuario. Si no puso su ahorro inicial, <see cref="IsConfigured"/> es false y el resto va vacío.</summary>
public class GetSavingsResponse
{
    public bool IsConfigured { get; init; }
    public decimal? InitialAmount { get; init; }
    public DateTime? StartDate { get; init; }
    public decimal Incomes { get; init; }
    public decimal Expenses { get; init; }
    public decimal Total { get; init; }

    /// <summary>Gastos en otra moneda sin tipo de cambio: no se restaron.</summary>
    public int ExcludedExpenses { get; init; }

    /// <summary>Del mes en curso hacia atrás, hasta el mes de inicio.</summary>
    public IReadOnlyList<SavingsMonthResponse> Months { get; init; } = [];
}

public class SavingsMonthResponse
{
    /// <summary>yyyy-MM.</summary>
    public string Month { get; init; } = string.Empty;
    public decimal Incomes { get; init; }
    public decimal Expenses { get; init; }
    public decimal Net { get; init; }
}
