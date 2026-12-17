using CobraBotPro.Domain.Enums;

namespace CobraBotPro.Application.BudgetServices.GetBudgetStatus.Models;

/// <summary>Cómo va cada presupuesto hoy: lo gastado del mes y de la semana (lunes a domingo).</summary>
public class GetBudgetStatusResponse
{
    public DateOnly Today { get; init; }
    public DateOnly WeekStart { get; init; }
    public DateOnly WeekEnd { get; init; }
    public DateOnly MonthStart { get; init; }
    public DateOnly MonthEnd { get; init; }
    /// <summary>Contando hoy.</summary>
    public int DaysLeftInWeek { get; init; }
    public int DaysLeftInMonth { get; init; }
    public IReadOnlyList<BudgetStatusItem> Budgets { get; init; } = [];
}

public class BudgetStatusItem
{
    public int Id { get; init; }
    public string Name { get; init; } = string.Empty;
    public string Icon { get; init; } = string.Empty;
    public string Color { get; init; } = string.Empty;
    public BudgetKind Kind { get; init; }
    public bool IsPool { get; init; }

    /// <summary>El monto de este mes, con lo que se le movió.</summary>
    public decimal MonthAmount { get; init; }
    public decimal MonthSpent { get; init; }
    public decimal MonthRemaining { get; init; }

    /// <summary>Null sin tope por semana.</summary>
    public decimal? WeeklyAmount { get; init; }
    public decimal? WeekSpent { get; init; }
    public decimal? WeekRemaining { get; init; }

    /// <summary>Algún gasto en otra moneda sin tipo de cambio quedó fuera.</summary>
    public bool HasUnknown { get; init; }

    /// <summary>Lo que de verdad queda: lo menor entre lo que le queda a la semana y al mes.</summary>
    public decimal Available { get; init; }
    /// <summary>De qué período sale <see cref="Available"/>.</summary>
    public BudgetPeriod AvailablePeriod { get; init; }
    /// <summary><see cref="Available"/> repartido en los días que le quedan a ese período (0 si ya no queda).</summary>
    public decimal PerDay { get; init; }
}
