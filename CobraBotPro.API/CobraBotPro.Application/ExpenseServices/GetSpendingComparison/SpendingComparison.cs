using CobraBotPro.Application.ExpenseServices.Analysis;
using CobraBotPro.Application.ExpenseServices.AskExpenseAnalyst;
using CobraBotPro.Application.ExpenseServices.GetSpendingComparison.Models;
using static CobraBotPro.Application.ExpenseServices.Analysis.SpendingAnalysis;

namespace CobraBotPro.Application.ExpenseServices.GetSpendingComparison;

/// <summary>Arma la comparación del Resumen a partir de los gastos (sin repositorios, para probarla suelta).</summary>
public static class SpendingComparison
{
    /// <summary>Meses que se promedian para un mes ya cerrado (el mirado y los 5 anteriores).</summary>
    public const int AverageMonths = 6;

    /// <param name="expenses">Del período y los anteriores que hagan falta (ver el handler), con monto en moneda local.</param>
    public static GetSpendingComparisonResponse Build(
        IReadOnlyList<AnalystExpense> expenses, AnalysisPeriod period, DateOnly start, DateOnly end, DateOnly today)
    {
        var ranges = GetComparisonRanges(period, start, end, today);
        var current = InRange(expenses, ranges.CurrentFrom, ranges.CurrentTo);
        var previous = InRange(expenses, ranges.PreviousFrom, ranges.PreviousTo);
        var currentByGroup = TotalsByGroup(current);
        var previousByGroup = TotalsByGroup(previous);
        var currentTotal = Total(current);
        var previousTotal = Total(previous);

        return new GetSpendingComparisonResponse
        {
            Ranges = ranges,
            Current = currentTotal,
            Previous = previousTotal,
            Change = Change(currentTotal, previousTotal),
            IsNew = previousTotal == 0 && currentTotal > 0,
            Groups = currentByGroup.Keys.Union(previousByGroup.Keys)
                .Order()
                .Select(key =>
                {
                    var now = currentByGroup.GetValueOrDefault(key);
                    var before = previousByGroup.GetValueOrDefault(key);
                    return new GroupComparison(key, now, before, Change(now, before), before == 0 && now > 0);
                })
                .ToList(),
            Projection = period == AnalysisPeriod.Month && ranges.Partial ? ProjectMonthEnd(expenses, today) : null,
            MonthlyAverage = period == AnalysisPeriod.Month && !ranges.Partial ? MonthlyAverage(expenses, start) : null,
        };
    }

    /// <summary>Cada gasto suma en su categoría y, si tiene, en su super categoría.</summary>
    private static Dictionary<string, decimal> TotalsByGroup(IEnumerable<AnalystExpense> expenses)
    {
        var totals = new Dictionary<string, decimal>();
        foreach (var e in expenses)
        {
            var amount = e.LocalAmount ?? 0;
            totals[CategoryKey(e)] = totals.GetValueOrDefault(CategoryKey(e)) + amount;
            if (SuperCategoryKey(e) is { } superKey) totals[superKey] = totals.GetValueOrDefault(superKey) + amount;
        }
        return totals;
    }

    private static decimal? MonthlyAverage(IReadOnlyList<AnalystExpense> expenses, DateOnly month)
    {
        var withSpending = MonthlyTotals(expenses, MonthRange(month, AverageMonths)).Where(t => t > 0).ToList();
        return withSpending.Count >= 2 ? withSpending.Average() : null;
    }
}
