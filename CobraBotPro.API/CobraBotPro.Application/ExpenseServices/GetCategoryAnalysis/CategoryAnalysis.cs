using CobraBotPro.Application.ExpenseServices.AskExpenseAnalyst;
using CobraBotPro.Application.ExpenseServices.GetCategoryAnalysis.Models;
using CobraBotPro.Application.ExpenseServices.GetExpenseAnalysis;
using CobraBotPro.Domain.Entities;
using static CobraBotPro.Application.ExpenseServices.Analysis.SpendingAnalysis;

namespace CobraBotPro.Application.ExpenseServices.GetCategoryAnalysis;

/// <summary>Qué se analiza: sus datos para el encabezado y qué gastos entran.</summary>
public record CategoryScope(string Key, string Name, string Color, string? Icon, string Subtitle, Func<AnalystExpense, bool> Includes);

/// <summary>Arma el detalle de una categoría a partir de los gastos (sin repositorios, para probarlo suelto).</summary>
public static class CategoryAnalysis
{
    private const int TopPlaces = 5;

    /// <summary>'cat:&lt;id&gt;', 'super:&lt;id&gt;' o 'none'; null si no es del usuario.</summary>
    public static CategoryScope? ResolveScope(string key, IReadOnlyCollection<ExpenseCategory> categories)
    {
        if (key == NoCategoryKey)
            return new CategoryScope(key, ExpenseAnalysisSummary.NoCategory, NoCategoryColor, null, "Gastos sin categoría", e => e.CategoryId is null);

        var parts = key.Split(':');
        if (parts.Length != 2 || !int.TryParse(parts[1], out var id)) return null;

        if (parts[0] == "cat")
        {
            var category = categories.FirstOrDefault(c => c.Id == id);
            return category is null
                ? null
                : new CategoryScope(key, category.Name, category.Color, category.Icon, category.SuperCategory?.Name ?? "Categoría", e => e.CategoryId == id);
        }

        if (parts[0] == "super")
        {
            var children = categories.Where(c => c.SuperCategoryId == id).ToList();
            var superCategory = children.FirstOrDefault()?.SuperCategory;
            return superCategory is null
                ? null
                : new CategoryScope(
                    key, superCategory.Name, superCategory.Color, superCategory.Icon,
                    $"Super categoría · {children.Count} {(children.Count == 1 ? "categoría" : "categorías")}",
                    e => e.SuperCategoryId == id);
        }

        return null;
    }

    /// <param name="all">Todos los gastos del mes en curso y los 12 anteriores (para la parte del total y el puesto).</param>
    public static GetCategoryAnalysisResponse Build(IReadOnlyList<AnalystExpense> all, CategoryScope scope, DateOnly today)
    {
        var expenses = all.Where(scope.Includes).ToList();
        var firstMonth = all.Count == 0 ? MonthStart(today) : MonthStart(all.Min(e => e.Date));

        return new GetCategoryAnalysisResponse
        {
            Key = scope.Key,
            Name = scope.Name,
            Color = scope.Color,
            Icon = scope.Icon,
            Subtitle = scope.Subtitle,
            Pace = PaceVsPreviousMonth(expenses, today),
            Projection = ProjectMonthEnd(expenses, today),
            Ranges = ExpenseAnalysisOverview.TrendRanges.Select(range => Range(all, expenses, scope.Key, today, range, firstMonth)).ToList(),
            Habits = Habits(expenses, today),
        };
    }

    private static CategoryRange Range(
        IReadOnlyList<AnalystExpense> all, IReadOnlyList<AnalystExpense> expenses, string key, DateOnly today, int range, DateOnly firstMonth)
    {
        var currentMonth = MonthStart(today);
        var months = MonthRange(today, range).Where(m => m >= firstMonth).ToList();
        var from = months[0];
        var to = MonthEnd(today);
        var inRange = InRange(expenses, from, to);
        var total = Total(InRange(all, from, to));
        var rank = key.StartsWith("super:") ? 0 : CategoryTrends(all, months, currentMonth).FindIndex(t => t.Key == key) + 1;

        // Día de la semana y finde: con los meses completos del rango. De la categoría no se saca nada: si
        // es el alquiler, sus gastos grandes son justamente lo que hay que ver.
        var completeTo = MonthEnd(currentMonth.AddMonths(-1));
        var week = from <= completeTo ? GetWeekStats(expenses, from, completeTo) : null;
        int? priciest = week is not null && week.PerWeekday.Any(d => d.Average > 0) ? PriciestWeekday(week) : null;
        var biggest = inRange.MaxBy(e => e.LocalAmount);
        var series = BuildMonthBars(expenses, today, range, firstMonth);

        return new CategoryRange(
            range,
            series.Bars,
            series.Average,
            total > 0 ? Total(inRange) / total : 0,
            rank,
            week,
            priciest,
            DescriptionGroups(inRange).OrderByDescending(g => g.Total).Take(TopPlaces).ToList(),
            biggest is null ? null : new BiggestExpense(biggest.Description.Trim(), biggest.Date, biggest.LocalAmount ?? 0));
    }

    private static CategoryHabits Habits(IReadOnlyList<AnalystExpense> expenses, DateOnly today)
    {
        var currentMonth = MonthStart(today);
        var lastMonth = currentMonth.AddMonths(-1);
        var useLastMonth = today.Day < 10;
        var (refFrom, refTo) = useLastMonth ? (lastMonth, MonthEnd(lastMonth)) : (currentMonth, today);
        var (otherFrom, otherTo) = useLastMonth ? (currentMonth, today) : (lastMonth, MonthEnd(lastMonth));

        var inReference = InRange(expenses, refFrom, refTo);
        var active = ActiveDates(expenses, refFrom, refTo);
        var windowDays = DaysBetween(refFrom, refTo);
        var otherActive = ActiveDates(expenses, otherFrom, otherTo).Count;
        var otherDays = DaysBetween(otherFrom, otherTo);
        string? LabelFor(int activeDays, int days) => activeDays > 0 ? Frequency(activeDays, days).Label : null;

        return new CategoryHabits(
            refFrom,
            useLastMonth,
            active.Count,
            windowDays,
            LabelFor(active.Count, windowDays),
            otherActive,
            otherDays,
            LabelFor(otherActive, otherDays),
            inReference.Count,
            Total(inReference),
            Enumerable.Range(0, windowDays)
                .Select(i => refFrom.AddDays(i))
                .Select(day => new StripDay(day, active.Contains(day), IsWeekend(day)))
                .ToList());
    }
}
