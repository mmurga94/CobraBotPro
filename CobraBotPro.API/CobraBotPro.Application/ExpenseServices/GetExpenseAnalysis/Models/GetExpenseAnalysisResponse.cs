using CobraBotPro.Application.ExpenseServices.Analysis;

namespace CobraBotPro.Application.ExpenseServices.GetExpenseAnalysis.Models;

/// <param name="Months">6 o 12: los meses que terminan en el mes en curso.</param>
/// <param name="Categories">Cada categoría con su serie del rango y el último mes completo contra su promedio.</param>
public record TrendsRange(
    int Months, IReadOnlyList<MonthBar> Bars, decimal? Average, MonthTotal? Highest, MonthTotal? Lowest,
    IReadOnlyList<CategoryTrend> Categories);

public enum HabitsPeriod
{
    /// <summary>Del 1 a hoy.</summary>
    CurrentMonth,
    LastMonth,
    /// <summary>Los 3 meses completos anteriores al en curso.</summary>
    ThreeMonths,
    SixMonths,
}

/// <param name="Threshold">Desde cuánto un gasto cuenta como grande y aislado.</param>
/// <param name="Largest">Descripción del más grande, para dar un ejemplo ("como Alquiler").</param>
public record LargeExpenses(decimal Threshold, int Count, string Largest);

/// <param name="From">El primer día con datos si el período empieza antes del primer gasto registrado.</param>
/// <param name="Week">Por día de la semana, sin los gastos grandes y aislados (<paramref name="Large"/>).</param>
/// <param name="HalfMonth">null en el mes en curso: las quincenas se miran en meses completos.</param>
/// <param name="Repeated">Lo que más se repite, sin los pagos fijos (van aparte).</param>
public record HabitsRange(
    HabitsPeriod Period, DateOnly From, DateOnly To, int Days, int ExpenseCount, WeekStats Week, LargeExpenses? Large,
    Heatmap Heatmap, IReadOnlyList<CategoryFrequency> Frequencies, HalfMonth? HalfMonth, IReadOnlyList<DescriptionGroup> Repeated);

/// <summary>
/// Todo lo del tab Analizar que no depende del período elegido en el Resumen: tendencias de 6 y 12
/// meses, hábitos de cada rango e insights. Va todo junto para que cambiar de rango sea instantáneo.
/// </summary>
public class GetExpenseAnalysisResponse
{
    public DateOnly Today { get; init; }

    /// <summary>Gastos en otra moneda sin tipo de cambio: no entran en ninguna cuenta.</summary>
    public int UnknownCount { get; init; }

    public required Pace Pace { get; init; }

    /// <summary>Cierre estimado del mes en curso; null si no hay meses anteriores con gastos.</summary>
    public decimal? Projection { get; init; }

    public IReadOnlyList<Insight> Insights { get; init; } = [];

    public IReadOnlyList<TrendsRange> Trends { get; init; } = [];

    public IReadOnlyList<HabitsRange> Habits { get; init; } = [];

    /// <summary>Alquiler, suscripciones y cuotas de los últimos 3 meses completos.</summary>
    public IReadOnlyList<DescriptionGroup> FixedPayments { get; init; } = [];
}
