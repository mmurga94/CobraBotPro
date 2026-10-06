using CobraBotPro.Application.ExpenseServices.Analysis;

namespace CobraBotPro.Application.ExpenseServices.GetCategoryAnalysis.Models;

public record BiggestExpense(string Description, DateOnly Date, decimal Amount);

/// <param name="Months">6 o 12: los meses que terminan en el mes en curso.</param>
/// <param name="Share">Parte de todo lo gastado en el rango, de 0 a 1.</param>
/// <param name="Rank">Puesto entre las categorías por gasto en el rango; 0 en una super categoría.</param>
/// <param name="Week">Por día de la semana en los meses completos del rango; null si todavía no hay.</param>
/// <param name="PriciestWeekday">0 = lunes … 6 = domingo; null si no hay gasto por día.</param>
/// <param name="Places">Dónde más se gasta: las descripciones (comercios) con más gasto.</param>
public record CategoryRange(
    int Months, IReadOnlyList<MonthBar> Bars, decimal? Average, decimal Share, int Rank, WeekStats? Week,
    int? PriciestWeekday, IReadOnlyList<DescriptionGroup> Places, BiggestExpense? Biggest);

public record StripDay(DateOnly Date, bool Active, bool Weekend);

/// <summary>
/// Cada cuánto se gasta: en el mes pasado durante los primeros días del mes (este todavía no dice
/// nada), si no en lo que va del mes. "Other" es el otro de los dos meses, para comparar.
/// </summary>
/// <param name="Label">"interdiario", "1 vez por semana"…; null sin gastos o con menos de una semana.</param>
/// <param name="Strip">Los días del mes de referencia: si hubo gasto y si fue fin de semana.</param>
public record CategoryHabits(
    DateOnly ReferenceMonth, bool UsesLastMonth, int ActiveDays, int WindowDays, string? Label, int OtherActiveDays,
    int OtherDays, string? OtherLabel, int Count, decimal Total, IReadOnlyList<StripDay> Strip);

/// <summary>Una categoría, una super categoría o lo que no tiene categoría, en los últimos 6 y 12 meses.</summary>
public class GetCategoryAnalysisResponse
{
    /// <summary>'cat:&lt;id&gt;', 'super:&lt;id&gt;' o 'none'.</summary>
    public string Key { get; init; } = string.Empty;

    public string Name { get; init; } = string.Empty;

    public string Color { get; init; } = string.Empty;

    public string? Icon { get; init; }

    /// <summary>La super categoría de la categoría, o qué es (super categoría, sin categoría).</summary>
    public string Subtitle { get; init; } = string.Empty;

    public required Pace Pace { get; init; }

    public decimal? Projection { get; init; }

    public IReadOnlyList<CategoryRange> Ranges { get; init; } = [];

    public required CategoryHabits Habits { get; init; }
}
