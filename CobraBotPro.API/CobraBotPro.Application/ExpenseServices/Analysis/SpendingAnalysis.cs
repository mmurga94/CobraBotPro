using System.Globalization;
using System.Text.RegularExpressions;
using CobraBotPro.Application.ExpenseServices.AskExpenseAnalyst;

namespace CobraBotPro.Application.ExpenseServices.Analysis;

public record Pace(int Day, DateOnly PreviousMonth, decimal Current, decimal Previous, decimal? Change);

public record WeekdayStat(decimal Total, int Days, decimal Average);

/// <param name="PerWeekday">Lunes … domingo.</param>
public record WeekStats(IReadOnlyList<WeekdayStat> PerWeekday, decimal WeekdayAverage, decimal WeekendAverage);

/// <param name="Label">null si el período es demasiado corto para decir cada cuánto.</param>
/// <param name="WeekendShare">De los días con gasto, la parte que fue sábado o domingo.</param>
public record CategoryFrequency(
    string Key, string Name, string Color, string? Icon, int ActiveDays, int WindowDays, int Count, decimal Total,
    decimal PerWeek, string? Label, decimal WeekendShare, decimal AverageTicket);

/// <param name="Level">0 sin gasto, 1–4 de menos a más; -1 fuera del período.</param>
public record HeatCell(DateOnly Date, decimal Amount, int Level);

/// <param name="Weeks">Una columna por semana, de lunes a domingo.</param>
public record Heatmap(IReadOnlyList<IReadOnlyList<HeatCell>> Weeks, int NoSpendDays);

/// <param name="First">Promedio por mes de lo gastado del 1 al 15.</param>
/// <param name="Second">Promedio por mes de lo gastado del 16 a fin de mes.</param>
public record HalfMonth(decimal First, decimal Second, decimal FirstShare, int Months);

/// <param name="FixedMonthly">Mismo monto (±5 %) una vez por mes: alquiler, suscripciones, cuotas.</param>
public record DescriptionGroup(
    string Description, int Count, decimal Total, decimal Min, decimal Max, int Months, string CategoryName,
    string CategoryColor, string? CategoryIcon, DateOnly LastDate, bool FixedMonthly);

/// <param name="Average">Promedio de los meses completos del rango (el mes en curso no entra).</param>
/// <param name="Change">Último mes completo contra el promedio; null si no hay promedio.</param>
public record CategoryTrend(
    string Key, int? CategoryId, string Name, string Color, string? Icon, IReadOnlyList<decimal> Series, decimal Total,
    decimal Average, decimal LastComplete, decimal? Change);

/// <param name="Total">null: el mes es anterior al primer gasto registrado (no es que no gastó).</param>
/// <param name="Change">Contra el mes anterior; null si no hay con qué comparar.</param>
public record MonthBar(DateOnly Month, decimal? Total, decimal? Change, bool IsCurrent);

public record MonthTotal(DateOnly Month, decimal Total);

/// <param name="Complete">Los meses completos con datos (sin el mes en curso), para promedio, máximo y mínimo.</param>
public record MonthSeries(IReadOnlyList<MonthBar> Bars, IReadOnlyList<MonthTotal> Complete, decimal? Average);

/// <param name="Partial">El período está en curso: los dos rangos se cortaron al mismo punto (hoy).</param>
public record ComparisonRanges(DateOnly CurrentFrom, DateOnly CurrentTo, DateOnly PreviousFrom, DateOnly PreviousTo, bool Partial);

public enum AnalysisPeriod
{
    Month,
    Week,
}

public enum InsightKind
{
    Pace,
    Frequency,
    Weekend,
    Rise,
    Drop,
    NoSpend,
    Fixed,
}

public enum InsightTone
{
    Good,
    Bad,
    Neutral,
}

/// <param name="CategoryKey">Para abrir el detalle de la categoría.</param>
public record Insight(
    string Id, InsightKind Kind, InsightTone Tone, string Kicker, string Title, string Body,
    string? CategoryKey = null, string? CategoryName = null, string? Color = null, string? Icon = null);

/// <summary>
/// Cálculos del tab Analizar (y de los hábitos que ve el analista): funciones puras sobre gastos ya en
/// moneda local, sin repositorios, así se prueban sueltas. Reciben solo gastos con monto local (los de
/// otra moneda sin tipo de cambio no se pueden sumar: van aparte, ver <see cref="Known"/>).
/// </summary>
public static class SpendingAnalysis
{
    public const string NoCategoryKey = "none";
    public const string NoCategoryColor = "#6b7280";

    /// <summary>Con menos de una semana de datos, "interdiario" sería adivinar.</summary>
    public const int MinDaysForFrequency = 7;

    public static readonly string[] MonthNames =
        ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

    public static readonly string[] WeekdayNames = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];

    // ---------- Fechas ----------

    /// <summary>0 = lunes … 6 = domingo.</summary>
    public static int MondayIndex(DateOnly date) => ((int)date.DayOfWeek + 6) % 7;

    public static bool IsWeekend(DateOnly date) => MondayIndex(date) >= 5;

    public static DateOnly MonthStart(DateOnly date) => new(date.Year, date.Month, 1);

    public static DateOnly MonthEnd(DateOnly date) => new(date.Year, date.Month, DaysInMonth(date));

    public static int DaysInMonth(DateOnly date) => DateTime.DaysInMonth(date.Year, date.Month);

    public static int DaysBetween(DateOnly from, DateOnly to) => to.DayNumber - from.DayNumber + 1;

    /// <summary>El día 1 de los <paramref name="count"/> meses que terminan en el de <paramref name="last"/>, del más viejo al más nuevo.</summary>
    public static List<DateOnly> MonthRange(DateOnly last, int count)
    {
        var end = MonthStart(last);
        return Enumerable.Range(0, count).Select(i => end.AddMonths(i - count + 1)).ToList();
    }

    public static string MonthName(DateOnly month) => MonthNames[month.Month - 1];

    private static bool InMonth(AnalystExpense e, DateOnly month) => e.Date.Year == month.Year && e.Date.Month == month.Month;

    // ---------- Datos ----------

    public static List<AnalystExpense> Known(IEnumerable<AnalystExpense> expenses) => expenses.Where(e => e.LocalAmount.HasValue).ToList();

    public static decimal Total(IEnumerable<AnalystExpense> expenses) => expenses.Sum(e => e.LocalAmount ?? 0);

    public static List<AnalystExpense> InRange(IEnumerable<AnalystExpense> expenses, DateOnly from, DateOnly to)
        => expenses.Where(e => e.Date >= from && e.Date <= to).ToList();

    /// <summary>Clave estable de la categoría: 'cat:&lt;id&gt;' o 'none'.</summary>
    public static string CategoryKey(AnalystExpense e) => e.CategoryId is { } id ? $"cat:{id}" : NoCategoryKey;

    public static string? SuperCategoryKey(AnalystExpense e) => e.SuperCategoryId is { } id ? $"super:{id}" : null;

    public static decimal[] MonthlyTotals(IEnumerable<AnalystExpense> expenses, IReadOnlyList<DateOnly> months)
    {
        var index = months.Select((m, i) => (m, i)).ToDictionary(x => (x.m.Year, x.m.Month), x => x.i);
        var totals = new decimal[months.Count];
        foreach (var e in expenses)
            if (index.TryGetValue((e.Date.Year, e.Date.Month), out var i)) totals[i] += e.LocalAmount ?? 0;
        return totals;
    }

    /// <summary>Variación relativa; null si no hay base con qué comparar.</summary>
    public static decimal? Change(decimal current, decimal previous) => previous > 0 ? (current - previous) / previous : null;

    // ---------- Mes en curso ----------

    /// <summary>
    /// Lo que va del mes contra lo que llevaba el mes anterior el mismo día. Compara al mismo punto del mes
    /// (no el mes entero), porque el mes en curso está incompleto.
    /// </summary>
    public static Pace PaceVsPreviousMonth(IReadOnlyList<AnalystExpense> expenses, DateOnly today)
    {
        var previousMonth = MonthStart(today).AddMonths(-1);
        var cutoff = Math.Min(today.Day, DaysInMonth(previousMonth));
        var current = Total(expenses.Where(e => InMonth(e, today) && e.Date.Day <= today.Day));
        var previous = Total(expenses.Where(e => InMonth(e, previousMonth) && e.Date.Day <= cutoff));
        return new Pace(today.Day, previousMonth, current, previous, Change(current, previous));
    }

    /// <summary>
    /// Cierre estimado del mes en curso: lo que va hasta hoy más lo que se suele gastar en los días que
    /// faltan (lo de esos mismos días en los últimos meses con gastos). No proyecta el ritmo diario: un
    /// gasto fijo de principio de mes, como el alquiler, se multiplicaría. null sin meses para comparar.
    /// </summary>
    public static decimal? ProjectMonthEnd(IReadOnlyList<AnalystExpense> expenses, DateOnly today, int lookback = 3)
    {
        var day = today.Day;
        var days = DaysInMonth(today);
        var spent = Total(expenses.Where(e => InMonth(e, today) && e.Date.Day <= day));

        var rests = new List<decimal>();
        for (var i = 1; i <= lookback; i++)
        {
            var month = MonthStart(today).AddMonths(-i);
            var inMonth = expenses.Where(e => InMonth(e, month)).ToList();
            var total = Total(inMonth);
            // Un mes sin registros no dice cuánto se gasta: es que no se usó la app.
            if (total == 0) continue;
            var monthDays = DaysInMonth(month);
            var remaining = monthDays - day;
            rests.Add(remaining > 0
                ? Total(inMonth.Where(e => e.Date.Day > day)) * (days - day) / remaining
                : total / monthDays * (days - day));
        }
        return rests.Count == 0 ? null : spent + rests.Average();
    }

    // ---------- Hábitos ----------

    /// <summary>
    /// Tope de un gasto "grande y aislado" (alquiler, una compra fuerte): el 20 % de un mes típico. Esos
    /// gastos se dejan fuera de los promedios por día, porque mueven el del día en que caen y no son un
    /// hábito. null si no hay meses con gastos para saber qué es un mes típico.
    /// </summary>
    public static decimal? LargeExpenseThreshold(IEnumerable<decimal> monthTotals)
    {
        var withSpending = monthTotals.Where(t => t > 0).ToList();
        return withSpending.Count == 0 ? null : 0.2m * withSpending.Average();
    }

    public static (List<AnalystExpense> Kept, List<AnalystExpense> Large) WithoutLarge(IEnumerable<AnalystExpense> expenses, decimal? threshold)
    {
        var all = expenses.ToList();
        if (threshold is not { } limit) return (all, []);
        return (all.Where(e => (e.LocalAmount ?? 0) < limit).ToList(), all.Where(e => (e.LocalAmount ?? 0) >= limit).ToList());
    }

    /// <summary>Gasto promedio por día de la semana y entre semana contra fin de semana (sábado y domingo).</summary>
    public static WeekStats GetWeekStats(IEnumerable<AnalystExpense> expenses, DateOnly from, DateOnly to)
    {
        var days = new int[7];
        for (var d = from; d <= to; d = d.AddDays(1)) days[MondayIndex(d)]++;
        var totals = new decimal[7];
        foreach (var e in InRange(expenses, from, to)) totals[MondayIndex(e.Date)] += e.LocalAmount ?? 0;

        var perWeekday = Enumerable.Range(0, 7)
            .Select(i => new WeekdayStat(totals[i], days[i], days[i] == 0 ? 0 : totals[i] / days[i]))
            .ToList();
        var weekdayDays = days.Take(5).Sum();
        var weekendDays = days[5] + days[6];
        return new WeekStats(
            perWeekday,
            weekdayDays == 0 ? 0 : totals.Take(5).Sum() / weekdayDays,
            weekendDays == 0 ? 0 : (totals[5] + totals[6]) / weekendDays);
    }

    /// <summary>El día de la semana con más gasto promedio (el primero si empatan).</summary>
    public static int PriciestWeekday(WeekStats week)
    {
        var best = 0;
        for (var i = 1; i < 7; i++)
            if (week.PerWeekday[i].Average > week.PerWeekday[best].Average) best = i;
        return best;
    }

    /// <summary>Días con gasto por semana → texto.</summary>
    public static string FrequencyLabel(decimal perWeek) => perWeek switch
    {
        >= 6m => "todos los días",
        >= 4.5m => "casi todos los días",
        >= 2.75m => "interdiario",
        >= 1.75m => "2 veces por semana",
        >= 0.75m => "1 vez por semana",
        >= 0.35m => "cada 2 semanas",
        >= 0.15m => "1 vez al mes",
        _ => "de vez en cuando",
    };

    /// <summary>Días con gasto por semana en un período; con menos de una semana no hay etiqueta.</summary>
    public static (decimal PerWeek, string? Label) Frequency(int activeDays, int windowDays)
    {
        if (windowDays <= 0) return (0, null);
        var perWeek = activeDays / (windowDays / 7m);
        return (perWeek, windowDays >= MinDaysForFrequency ? FrequencyLabel(perWeek) : null);
    }

    /// <summary>Cada cuánto se gasta en cada categoría: días con gasto en el período, de la más frecuente a la menos.</summary>
    public static List<CategoryFrequency> CategoryFrequencies(IEnumerable<AnalystExpense> expenses, DateOnly from, DateOnly to)
    {
        var windowDays = DaysBetween(from, to);
        if (windowDays <= 0) return [];

        return InRange(expenses, from, to)
            .GroupBy(CategoryKey)
            .Select(group =>
            {
                var list = group.ToList();
                var first = list[0];
                var dates = list.Select(e => e.Date).Distinct().ToList();
                var total = Total(list);
                var (perWeek, label) = Frequency(dates.Count, windowDays);
                return new CategoryFrequency(
                    group.Key,
                    first.Category ?? ExpenseAnalysisSummary.NoCategory,
                    first.CategoryColor ?? NoCategoryColor,
                    first.CategoryIcon,
                    dates.Count,
                    windowDays,
                    list.Count,
                    total,
                    perWeek,
                    label,
                    (decimal)dates.Count(IsWeekend) / dates.Count,
                    total / list.Count);
            })
            .OrderByDescending(f => f.ActiveDays)
            .ThenByDescending(f => f.Total)
            .ToList();
    }

    /// <summary>Días del período en los que hubo gasto.</summary>
    public static HashSet<DateOnly> ActiveDates(IEnumerable<AnalystExpense> expenses, DateOnly from, DateOnly to)
        => InRange(expenses, from, to).Select(e => e.Date).ToHashSet();

    /// <summary>
    /// Calendario de gasto por día, en columnas de semanas (lunes a domingo). Los niveles salen de los
    /// cuartiles de los días con gasto: así un día de alquiler no deja todo el resto en el mismo color.
    /// </summary>
    public static Heatmap DailyHeatmap(IEnumerable<AnalystExpense> expenses, DateOnly from, DateOnly to)
    {
        if (from > to) return new Heatmap([], 0);

        var byDay = InRange(expenses, from, to).GroupBy(e => e.Date).ToDictionary(g => g.Key, g => Total(g));
        var amounts = byDay.Values.Where(v => v > 0).OrderBy(v => v).ToList();
        decimal Quantile(decimal q) => amounts.Count == 0 ? 0 : amounts[Math.Min(amounts.Count - 1, (int)Math.Floor(q * amounts.Count))];
        var (q1, q2, q3) = (Quantile(0.25m), Quantile(0.5m), Quantile(0.75m));
        int LevelOf(decimal v) => v <= 0 ? 0 : v <= q1 ? 1 : v <= q2 ? 2 : v <= q3 ? 3 : 4;

        var weeks = new List<IReadOnlyList<HeatCell>>();
        var noSpendDays = 0;
        var end = to.AddDays(6 - MondayIndex(to));
        for (var weekStart = from.AddDays(-MondayIndex(from)); weekStart <= end; weekStart = weekStart.AddDays(7))
        {
            var week = new List<HeatCell>(7);
            for (var i = 0; i < 7; i++)
            {
                var date = weekStart.AddDays(i);
                var inside = date >= from && date <= to;
                var amount = inside ? byDay.GetValueOrDefault(date) : 0;
                if (inside && amount == 0) noSpendDays++;
                week.Add(new HeatCell(date, amount, inside ? LevelOf(amount) : -1));
            }
            weeks.Add(week);
        }
        return new Heatmap(weeks, noSpendDays);
    }

    /// <summary>
    /// Promedio por mes de lo gastado del 1 al 15 y del 16 a fin de mes (quincenas: en muchos lados se
    /// cobra en dos partes). Solo los meses dados (completos) que tienen gastos.
    /// </summary>
    public static HalfMonth? HalfMonthSplit(IEnumerable<AnalystExpense> expenses, IReadOnlyList<DateOnly> months)
    {
        var list = expenses.ToList();
        decimal first = 0, second = 0;
        var counted = 0;
        foreach (var month in months)
        {
            var inMonth = list.Where(e => InMonth(e, month)).ToList();
            if (inMonth.Count == 0) continue;
            counted++;
            first += Total(inMonth.Where(e => e.Date.Day <= 15));
            second += Total(inMonth.Where(e => e.Date.Day > 15));
        }
        if (counted == 0 || first + second == 0) return null;
        return new HalfMonth(first / counted, second / counted, first / (first + second), counted);
    }

    /// <summary>Gastos agrupados por descripción (mismo comercio), sin distinguir mayúsculas ni espacios.</summary>
    public static List<DescriptionGroup> DescriptionGroups(IEnumerable<AnalystExpense> expenses)
    {
        return expenses
            .Where(e => !string.IsNullOrWhiteSpace(e.Description))
            .GroupBy(e => Regex.Replace(e.Description.Trim().ToLowerInvariant(), @"\s+", " "))
            .Select(group =>
            {
                var list = group.ToList();
                var latest = list.MaxBy(e => e.Date)!;
                var min = list.Min(e => e.LocalAmount ?? 0);
                var max = list.Max(e => e.LocalAmount ?? 0);
                var months = list.Select(e => (e.Date.Year, e.Date.Month)).Distinct().Count();
                return new DescriptionGroup(
                    latest.Description.Trim(),
                    list.Count,
                    Total(list),
                    min,
                    max,
                    months,
                    latest.Category ?? ExpenseAnalysisSummary.NoCategory,
                    latest.CategoryColor ?? NoCategoryColor,
                    latest.CategoryIcon,
                    latest.Date,
                    months >= 2 && list.Count <= months + 1 && max - min <= max * 0.05m);
            })
            .ToList();
    }

    /// <summary>
    /// Pagos fijos de los últimos <paramref name="months"/> meses completos: mismo monto una vez por mes
    /// (alquiler, suscripciones, cuotas) y que siguen vigentes (se cobraron el último mes). Se pierden de
    /// vista porque no se eligen cada vez.
    /// </summary>
    public static List<DescriptionGroup> FixedPayments(IEnumerable<AnalystExpense> expenses, DateOnly lastCompleteMonth, int months = 3)
    {
        var from = MonthStart(lastCompleteMonth).AddMonths(-(months - 1));
        return DescriptionGroups(InRange(expenses, from, MonthEnd(lastCompleteMonth)))
            .Where(g => g.FixedMonthly && g.LastDate.Year == lastCompleteMonth.Year && g.LastDate.Month == lastCompleteMonth.Month)
            .OrderByDescending(g => g.Max)
            .ToList();
    }

    /// <summary>Lo que más se repite: mismo comercio al menos dos veces, de más veces a menos.</summary>
    public static List<DescriptionGroup> RepeatedExpenses(IEnumerable<AnalystExpense> expenses, int limit = 5)
        => DescriptionGroups(expenses)
            .Where(g => g.Count > 1)
            .OrderByDescending(g => g.Count)
            .ThenByDescending(g => g.Total)
            .Take(limit)
            .ToList();

    // ---------- Tendencias ----------

    /// <summary>
    /// Barras de los <paramref name="range"/> meses que terminan en el mes en curso, cada una con su
    /// variación contra el mes anterior. Los meses anteriores a <paramref name="firstMonth"/> (el del
    /// primer gasto registrado) van sin barra.
    /// </summary>
    public static MonthSeries BuildMonthBars(IReadOnlyList<AnalystExpense> expenses, DateOnly today, int range, DateOnly firstMonth)
    {
        var currentMonth = MonthStart(today);
        var allMonths = MonthRange(today, range + 1);
        var totals = MonthlyTotals(expenses, allMonths);
        var bars = new List<MonthBar>(range);
        var complete = new List<MonthTotal>();
        for (var i = 1; i < allMonths.Count; i++)
        {
            var month = allMonths[i];
            var hasData = month >= firstMonth;
            var isCurrent = month == currentMonth;
            bars.Add(new MonthBar(
                month,
                hasData ? totals[i] : null,
                !isCurrent && hasData && allMonths[i - 1] >= firstMonth ? Change(totals[i], totals[i - 1]) : null,
                isCurrent));
            if (hasData && !isCurrent) complete.Add(new MonthTotal(month, totals[i]));
        }
        return new MonthSeries(bars, complete, complete.Count == 0 ? null : complete.Average(m => m.Total));
    }

    /// <summary>Por categoría: la serie de los meses dados y cómo le fue al último mes completo contra su promedio.</summary>
    public static List<CategoryTrend> CategoryTrends(IEnumerable<AnalystExpense> expenses, IReadOnlyList<DateOnly> months, DateOnly currentMonth)
    {
        var monthSet = months.Select(m => (m.Year, m.Month)).ToHashSet();
        var complete = months.Where(m => m.Year != currentMonth.Year || m.Month != currentMonth.Month).ToList();

        return expenses
            .Where(e => monthSet.Contains((e.Date.Year, e.Date.Month)))
            .GroupBy(CategoryKey)
            .Select(group =>
            {
                var list = group.ToList();
                var first = list[0];
                var completeSeries = MonthlyTotals(list, complete);
                var average = completeSeries.Length == 0 ? 0 : completeSeries.Average();
                var lastComplete = completeSeries.Length == 0 ? 0 : completeSeries[^1];
                return new CategoryTrend(
                    group.Key,
                    first.CategoryId,
                    first.Category ?? ExpenseAnalysisSummary.NoCategory,
                    first.CategoryColor ?? NoCategoryColor,
                    first.CategoryIcon,
                    MonthlyTotals(list, months),
                    Total(list),
                    average,
                    lastComplete,
                    Change(lastComplete, average));
            })
            .OrderByDescending(t => t.Total)
            .ToList();
    }

    // ---------- Comparación de períodos ----------

    /// <summary>
    /// Con qué se compara el mes o la semana que se está mirando: el anterior del mismo tipo. Si está en
    /// curso, los dos se cortan al mismo punto, para no comparar un mes a medias contra uno entero.
    /// </summary>
    public static ComparisonRanges GetComparisonRanges(AnalysisPeriod period, DateOnly start, DateOnly end, DateOnly today)
    {
        var ongoing = start <= today && today <= end;
        if (period == AnalysisPeriod.Week)
        {
            var last = ongoing ? today : end;
            return new ComparisonRanges(start, last, start.AddDays(-7), last.AddDays(-7), ongoing);
        }

        var previousMonth = MonthStart(start).AddMonths(-1);
        if (!ongoing) return new ComparisonRanges(start, end, previousMonth, MonthEnd(previousMonth), false);
        var day = Math.Min(today.Day, DaysInMonth(previousMonth));
        return new ComparisonRanges(start, today, previousMonth, new DateOnly(previousMonth.Year, previousMonth.Month, day), true);
    }

    // ---------- Insights ----------

    private record CategoryMove(CategoryTrend Trend, decimal Base, decimal Diff, decimal? Change);

    private static string Percent(decimal value) => $"{Math.Round(Math.Abs(value) * 100, MidpointRounding.AwayFromZero)}%";

    private static string Times(decimal ratio) => $"{ratio.ToString("0.0", CultureInfo.InvariantCulture)}×";

    /// <summary>
    /// Lo que se le muestra arriba del Resumen: pocas cosas concretas sobre cómo va el mes y los hábitos,
    /// cada una con los números que la respaldan. Si no hay datos para algo, no se dice.
    /// </summary>
    public static List<Insight> BuildInsights(IReadOnlyList<AnalystExpense> expenses, DateOnly today, Func<decimal, string> money)
    {
        var insights = new List<Insight>();
        var month = MonthStart(today);
        var lastMonth = month.AddMonths(-1);

        // Cómo va el mes contra el anterior al mismo día.
        var pace = PaceVsPreviousMonth(expenses, today);
        if (today.Day >= 3 && pace.Change is { } paceChange)
        {
            var previousName = MonthName(pace.PreviousMonth);
            var similar = Math.Abs(paceChange) < 0.03m;
            insights.Add(new Insight(
                "pace",
                InsightKind.Pace,
                similar ? InsightTone.Neutral : paceChange < 0 ? InsightTone.Good : InsightTone.Bad,
                "Ritmo del mes",
                similar
                    ? $"Vas parecido a {previousName}"
                    : $"Vas {Percent(paceChange)} por {(paceChange < 0 ? "debajo" : "encima")} de {previousName}",
                $"Al día {today.Day} llevas {money(pace.Current)}; en {previousName} a esta altura llevabas {money(pace.Previous)}."));
        }

        // Cada cuánto: del mes pasado si este recién empieza, si no de lo que va del mes.
        var useLastMonth = today.Day < 10;
        var refFrom = useLastMonth ? lastMonth : month;
        var refTo = useLastMonth ? MonthEnd(lastMonth) : today;
        var refLabel = useLastMonth ? $"En {MonthName(lastMonth)}" : "Este mes";
        var frequent = CategoryFrequencies(expenses, refFrom, refTo)
            .Where(f => f.Key != NoCategoryKey && f.Label is not null && f.PerWeek >= 2.75m && f.ActiveDays >= 4)
            .Take(2);
        foreach (var f in frequent)
        {
            insights.Add(new Insight(
                $"frequency-{f.Key}",
                InsightKind.Frequency,
                InsightTone.Neutral,
                "Frecuencia",
                $"{f.Name}: {f.Label}",
                $"{refLabel} gastaste {f.ActiveDays} de {f.WindowDays} días, con un ticket promedio de {money(f.AverageTicket)}.",
                f.Key, f.Name, f.Color, f.Icon));
        }

        // Fin de semana contra entre semana, en los últimos 3 meses completos.
        var habitFrom = lastMonth.AddMonths(-2);
        var habitTo = MonthEnd(lastMonth);
        var threshold = LargeExpenseThreshold(MonthlyTotals(expenses, MonthRange(lastMonth, 6)));
        var habitExpenses = WithoutLarge(InRange(expenses, habitFrom, habitTo), threshold).Kept;
        if (ActiveDates(habitExpenses, habitFrom, habitTo).Count >= 20)
        {
            var week = GetWeekStats(habitExpenses, habitFrom, habitTo);
            if (week.WeekdayAverage > 0 && week.WeekendAverage > 0)
            {
                var ratio = week.WeekendAverage / week.WeekdayAverage;
                if (ratio >= 1.25m || ratio <= 0.8m)
                {
                    var weekendMore = ratio >= 1.25m;
                    insights.Add(new Insight(
                        "weekend",
                        InsightKind.Weekend,
                        InsightTone.Neutral,
                        weekendMore ? "Fin de semana" : "Entre semana",
                        weekendMore
                            ? $"El finde gastas {Times(ratio)} más por día"
                            : $"Entre semana gastas {Times(1 / ratio)} más por día",
                        $"{money(week.WeekendAverage)} por día sábado y domingo vs {money(week.WeekdayAverage)} de lunes a viernes, en los últimos 3 meses."));
                }
            }
        }

        // La categoría que más subió y la que más bajó: el mes pasado contra los 3 anteriores.
        var baseMonths = MonthRange(lastMonth.AddMonths(-1), 3);
        var typicalMonths = MonthlyTotals(expenses, baseMonths).Where(t => t > 0).ToList();
        var typicalMonth = typicalMonths.Count == 0 ? 0 : typicalMonths.Average();
        var moves = CategoryTrends(expenses, [.. baseMonths, lastMonth], month)
            .Where(t => t.Key != NoCategoryKey)
            .Select(t =>
            {
                var baseAverage = t.Series.Take(3).Average();
                return new CategoryMove(t, baseAverage, t.LastComplete - baseAverage, Change(t.LastComplete, baseAverage));
            })
            // Que el cambio pese: al menos 25 % y un 5 % de un mes típico (si no, una categoría chica salta).
            .Where(m => m.Change is { } c && Math.Abs(c) >= 0.25m && Math.Abs(m.Diff) >= typicalMonth * 0.05m)
            .ToList();
        var rise = moves.Where(m => m.Diff > 0).MaxBy(m => m.Diff);
        var drop = moves.Where(m => m.Diff < 0).MinBy(m => m.Diff);
        foreach (var move in new[] { rise, drop })
        {
            if (move?.Change is not { } moveChange) continue;
            var up = move.Diff > 0;
            insights.Add(new Insight(
                $"{(up ? "rise" : "drop")}-{move.Trend.Key}",
                up ? InsightKind.Rise : InsightKind.Drop,
                up ? InsightTone.Bad : InsightTone.Good,
                up ? "Subió" : "Bajó",
                $"{move.Trend.Name} {(up ? "subió" : "bajó")} {Percent(moveChange)}",
                $"{money(move.Trend.LastComplete)} en {MonthName(lastMonth)} vs {money(move.Base)} de promedio en los 3 meses anteriores.",
                move.Trend.Key, move.Trend.Name, move.Trend.Color, move.Trend.Icon));
        }

        // Días sin gastar el mes pasado (solo si usó la app ese mes).
        var lastActive = ActiveDates(expenses, lastMonth, MonthEnd(lastMonth)).Count;
        var noSpend = DaysInMonth(lastMonth) - lastActive;
        if (lastActive >= 10 && noSpend >= 3)
        {
            insights.Add(new Insight(
                "no-spend",
                InsightKind.NoSpend,
                InsightTone.Good,
                "Días sin gastos",
                $"{noSpend} días sin gastar en {MonthName(lastMonth)}",
                $"De {DaysInMonth(lastMonth)} días, en {lastActive} registraste algún gasto."));
        }

        // Pagos fijos (alquiler, suscripciones): suman todos los meses sin que se elijan cada vez.
        var fixedPayments = FixedPayments(expenses, lastMonth);
        if (fixedPayments.Count >= 2)
        {
            var monthly = fixedPayments.Sum(g => g.Total / g.Count);
            var names = string.Join(", ", fixedPayments.Take(3).Select(g => g.Description));
            insights.Add(new Insight(
                "fixed",
                InsightKind.Fixed,
                InsightTone.Neutral,
                "Pagos fijos",
                $"Tus pagos fijos suman {money(monthly)} al mes",
                $"{fixedPayments.Count} gastos se repiten cada mes con el mismo monto: {names}{(fixedPayments.Count > 3 ? "…" : ".")}"));
        }

        return insights;
    }
}
