using CobraBotPro.Application.ExpenseServices.Analysis;
using CobraBotPro.Application.ExpenseServices.AskExpenseAnalyst;
using CobraBotPro.Application.ExpenseServices.GetExpenseAnalysis.Models;
using static CobraBotPro.Application.ExpenseServices.Analysis.SpendingAnalysis;

namespace CobraBotPro.Application.ExpenseServices.GetExpenseAnalysis;

/// <summary>Arma la respuesta del tab Analizar a partir de los gastos (sin repositorios, para probarla suelta).</summary>
public static class ExpenseAnalysisOverview
{
    public static readonly int[] TrendRanges = [6, 12];
    private const int RepeatedLimit = 5;

    /// <param name="expenses">Los del mes en curso y los 12 anteriores, con monto en moneda local.</param>
    public static GetExpenseAnalysisResponse Build(IReadOnlyList<AnalystExpense> expenses, int unknownCount, DateOnly today, string currency)
    {
        var lastMonth = MonthStart(today).AddMonths(-1);
        DateOnly? firstDate = expenses.Count == 0 ? null : expenses.Min(e => e.Date);
        var firstMonth = firstDate is { } first ? MonthStart(first) : MonthStart(today);
        var threshold = LargeExpenseThreshold(MonthlyTotals(expenses, MonthRange(lastMonth, 6)));
        var fixedPayments = FixedPayments(expenses, lastMonth);

        return new GetExpenseAnalysisResponse
        {
            Today = today,
            UnknownCount = unknownCount,
            Pace = PaceVsPreviousMonth(expenses, today),
            Projection = ProjectMonthEnd(expenses, today),
            Insights = BuildInsights(expenses, today, amount => AnalysisMoney.Format(amount, currency)),
            Trends = TrendRanges.Select(range => Trends(expenses, today, range, firstMonth)).ToList(),
            Habits = Enum.GetValues<HabitsPeriod>().Select(period => Habits(expenses, today, period, firstDate, threshold, fixedPayments)).ToList(),
            FixedPayments = fixedPayments,
        };
    }

    private static TrendsRange Trends(IReadOnlyList<AnalystExpense> expenses, DateOnly today, int range, DateOnly firstMonth)
    {
        var series = BuildMonthBars(expenses, today, range, firstMonth);
        var months = MonthRange(today, range).Where(m => m >= firstMonth).ToList();
        return new TrendsRange(
            range,
            series.Bars,
            series.Average,
            series.Complete.MaxBy(m => m.Total),
            series.Complete.MinBy(m => m.Total),
            CategoryTrends(expenses, months, MonthStart(today)));
    }

    private static HabitsRange Habits(
        IReadOnlyList<AnalystExpense> expenses, DateOnly today, HabitsPeriod period, DateOnly? firstDate, decimal? threshold,
        IReadOnlyList<DescriptionGroup> fixedPayments)
    {
        var lastMonth = MonthStart(today).AddMonths(-1);
        List<DateOnly> months = period switch
        {
            HabitsPeriod.CurrentMonth => [],
            HabitsPeriod.LastMonth => [lastMonth],
            HabitsPeriod.ThreeMonths => MonthRange(lastMonth, 3),
            _ => MonthRange(lastMonth, 6),
        };
        var from = period == HabitsPeriod.CurrentMonth ? MonthStart(today) : months[0];
        var to = period == HabitsPeriod.CurrentMonth ? today : MonthEnd(lastMonth);
        // Antes del primer gasto registrado no hay datos: contar esos días bajaría todos los promedios.
        if (firstDate is { } first && from < first) from = first;
        var days = from <= to ? DaysBetween(from, to) : 0;

        var inWindow = days > 0 ? InRange(expenses, from, to) : [];
        var (kept, large) = WithoutLarge(inWindow, threshold);
        var fixedNames = fixedPayments.Select(g => g.Description.ToLowerInvariant()).ToHashSet();

        return new HabitsRange(
            period,
            from,
            to,
            days,
            inWindow.Count,
            GetWeekStats(kept, from, to),
            large.Count > 0 && threshold is { } limit
                ? new LargeExpenses(limit, large.Count, large.MaxBy(e => e.LocalAmount)!.Description.Trim())
                : null,
            DailyHeatmap(inWindow, from, to),
            CategoryFrequencies(inWindow, from, to),
            months.Count > 0 ? HalfMonthSplit(kept, months) : null,
            // Los pagos fijos van aparte: acá quedarían al fondo, porque se repiten una sola vez por mes.
            RepeatedExpenses(inWindow, 10).Where(r => !fixedNames.Contains(r.Description.ToLowerInvariant())).Take(RepeatedLimit).ToList());
    }
}
