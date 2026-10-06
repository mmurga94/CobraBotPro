using CobraBotPro.Application.ExpenseServices.Analysis;
using CobraBotPro.Application.ExpenseServices.AskExpenseAnalyst;
using FluentAssertions;

namespace CobraBotPro.Application.Tests.ExpenseServices;

public class SpendingAnalysisTests
{
    private static readonly DateOnly Today = new(2026, 10, 6);

    private static string Money(decimal amount) => AnalysisMoney.Format(amount, "PEN");

    internal static AnalystExpense Expense(
        DateOnly date, decimal? amount, int? categoryId, string? category, string description = "x", int? superCategoryId = null)
        => new(date, description, category, null, amount, CategoryId: categoryId, CategoryColor: "#ffffff", SuperCategoryId: superCategoryId);

    /// <summary>
    /// Desde octubre 2025: alquiler el 1 de cada mes, comida un día sí y otro no, salidas el finde y
    /// transporte entre semana.
    /// </summary>
    internal static List<AnalystExpense> History(DateOnly until, DateOnly? from = null)
    {
        var expenses = new List<AnalystExpense>();
        for (var day = from ?? new DateOnly(2025, 10, 1); day <= until; day = day.AddDays(1))
        {
            var weekday = SpendingAnalysis.MondayIndex(day);
            if (day.Day == 1) expenses.Add(Expense(day, 1200m, 1, "Alquiler", "Alquiler depa"));
            if (day.DayNumber % 2 == 0) expenses.Add(Expense(day, 18m, 2, "Comida calle", "Franquicias uni", superCategoryId: 9));
            if (weekday >= 5) expenses.Add(Expense(day, 60m, 3, "Salidas", "Bar", superCategoryId: 9));
            if (weekday < 5) expenses.Add(Expense(day, 3m, 4, "Transporte", "Metropolitano"));
        }
        return expenses;
    }

    private static readonly List<AnalystExpense> Expenses = History(Today);

    // ---------- Fechas ----------

    [Fact]
    public void MondayIndex_ShouldStartTheWeekOnMonday()
    {
        SpendingAnalysis.MondayIndex(new DateOnly(2026, 10, 5)).Should().Be(0);
        SpendingAnalysis.MondayIndex(new DateOnly(2026, 10, 6)).Should().Be(1);
        SpendingAnalysis.MondayIndex(new DateOnly(2026, 10, 4)).Should().Be(6);
        SpendingAnalysis.IsWeekend(new DateOnly(2026, 10, 3)).Should().BeTrue();
    }

    [Fact]
    public void MonthRange_ShouldEndInTheGivenMonth()
    {
        SpendingAnalysis.MonthRange(Today, 3).Should().Equal(new DateOnly(2026, 8, 1), new DateOnly(2026, 9, 1), new DateOnly(2026, 10, 1));
        SpendingAnalysis.DaysBetween(new DateOnly(2026, 9, 1), new DateOnly(2026, 9, 30)).Should().Be(30);
        SpendingAnalysis.MonthEnd(new DateOnly(2024, 2, 10)).Should().Be(new DateOnly(2024, 2, 29));
    }

    // ---------- Datos ----------

    [Fact]
    public void Known_ShouldLeaveOutForeignExpensesWithoutConversion()
    {
        SpendingAnalysis.Known([Expense(Today, 10m, 1, "Comida"), Expense(Today, null, 1, "Comida")]).Should().HaveCount(1);
    }

    [Fact]
    public void MonthlyTotals_ShouldTotalEachMonth()
    {
        var totals = SpendingAnalysis.MonthlyTotals(Expenses, [new DateOnly(2026, 9, 1), new DateOnly(2026, 10, 1)]);

        totals[0].Should().Be(SpendingAnalysis.Total(Expenses.Where(e => e.Date.Month == 9 && e.Date.Year == 2026)));
        totals[1].Should().BeInRange(1200m, 1500m);
    }

    // ---------- Mes en curso ----------

    [Fact]
    public void PaceVsPreviousMonth_ShouldCompareUpToTheSameDay()
    {
        var pace = SpendingAnalysis.PaceVsPreviousMonth(Expenses, Today);

        pace.Day.Should().Be(6);
        pace.PreviousMonth.Should().Be(new DateOnly(2026, 9, 1));
        pace.Current.Should().Be(SpendingAnalysis.Total(SpendingAnalysis.InRange(Expenses, new DateOnly(2026, 10, 1), Today)));
        pace.Previous.Should().Be(SpendingAnalysis.Total(SpendingAnalysis.InRange(Expenses, new DateOnly(2026, 9, 1), new DateOnly(2026, 9, 6))));
    }

    [Fact]
    public void PaceVsPreviousMonth_ShouldCutAtTheEndOfAShorterPreviousMonth()
    {
        var pace = SpendingAnalysis.PaceVsPreviousMonth(Expenses, new DateOnly(2026, 3, 31));

        pace.Previous.Should().Be(SpendingAnalysis.Total(Expenses.Where(e => e.Date.Year == 2026 && e.Date.Month == 2)));
    }

    [Fact]
    public void ProjectMonthEnd_ShouldNotMultiplyTheRentOfTheFirstDay()
    {
        var projection = SpendingAnalysis.ProjectMonthEnd(Expenses, Today)!.Value;
        var september = SpendingAnalysis.Total(Expenses.Where(e => e.Date.Year == 2026 && e.Date.Month == 9));

        // Proyectar el ritmo diario daría unas 5 veces el alquiler; tiene que quedar cerca de un mes normal.
        Math.Abs(projection - september).Should().BeLessThan(september * 0.08m);
        var naive = SpendingAnalysis.Total(SpendingAnalysis.InRange(Expenses, new DateOnly(2026, 10, 1), Today)) / 6 * 31;
        naive.Should().BeGreaterThan(projection * 2);
    }

    [Fact]
    public void ProjectMonthEnd_WithoutPreviousMonths_ShouldBeNull()
    {
        SpendingAnalysis.ProjectMonthEnd(SpendingAnalysis.InRange(Expenses, new DateOnly(2026, 10, 1), Today), Today).Should().BeNull();
    }

    // ---------- Hábitos ----------

    [Fact]
    public void LargeExpenseThreshold_ShouldLeaveTheRentOutOfHabits()
    {
        var threshold = SpendingAnalysis.LargeExpenseThreshold(SpendingAnalysis.MonthlyTotals(Expenses, SpendingAnalysis.MonthRange(new DateOnly(2026, 9, 1), 6)));

        threshold.Should().BeInRange(100m, 1200m);
        var (kept, large) = SpendingAnalysis.WithoutLarge(Expenses, threshold);
        large.Should().HaveCount(13).And.OnlyContain(e => e.Category == "Alquiler");
        (kept.Count + large.Count).Should().Be(Expenses.Count);
    }

    [Fact]
    public void GetWeekStats_ShouldShowTheWeekendIsPricierPerDay()
    {
        var threshold = SpendingAnalysis.LargeExpenseThreshold(SpendingAnalysis.MonthlyTotals(Expenses, SpendingAnalysis.MonthRange(new DateOnly(2026, 9, 1), 6)));
        var kept = SpendingAnalysis.WithoutLarge(Expenses, threshold).Kept;

        var week = SpendingAnalysis.GetWeekStats(kept, new DateOnly(2026, 7, 1), new DateOnly(2026, 9, 30));

        week.PerWeekday.Sum(d => d.Days).Should().Be(92);
        week.WeekendAverage.Should().BeGreaterThan(week.WeekdayAverage * 3);
        // Transporte 3 entre semana + comida 18 un día sí y otro no: unos 12 por día hábil.
        week.WeekdayAverage.Should().BeApproximately(12m, 1m);
    }

    [Theory]
    [InlineData(15, 30, "interdiario")]
    [InlineData(21, 30, "casi todos los días")]
    [InlineData(30, 30, "todos los días")]
    [InlineData(8, 30, "2 veces por semana")]
    [InlineData(4, 30, "1 vez por semana")]
    [InlineData(2, 30, "cada 2 semanas")]
    [InlineData(1, 30, "1 vez al mes")]
    [InlineData(1, 92, "de vez en cuando")]
    public void Frequency_ShouldNameHowOftenItHappens(int activeDays, int windowDays, string label)
    {
        SpendingAnalysis.Frequency(activeDays, windowDays).Label.Should().Be(label);
    }

    [Fact]
    public void Frequency_WithLessThanAWeek_ShouldNotGuess()
    {
        SpendingAnalysis.Frequency(1, 2).Label.Should().BeNull();
    }

    [Fact]
    public void CategoryFrequencies_ShouldFindEveryOtherDayFoodAndAlmostDailyTransport()
    {
        var frequencies = SpendingAnalysis.CategoryFrequencies(Expenses, new DateOnly(2026, 9, 1), new DateOnly(2026, 9, 30));

        var food = frequencies.Single(f => f.Name == "Comida calle");
        food.ActiveDays.Should().Be(15);
        food.WindowDays.Should().Be(30);
        food.Label.Should().Be("interdiario");
        food.Key.Should().Be("cat:2");
        frequencies.Single(f => f.Name == "Transporte").Label.Should().Be("casi todos los días");
        frequencies.Single(f => f.Name == "Salidas").WeekendShare.Should().Be(1m);
        frequencies[0].Name.Should().Be("Transporte");
    }

    [Fact]
    public void DailyHeatmap_ShouldBuildWholeWeeksFromMondayToSunday()
    {
        var heatmap = SpendingAnalysis.DailyHeatmap(Expenses, new DateOnly(2026, 9, 1), new DateOnly(2026, 9, 30));

        heatmap.Weeks.Should().HaveCount(5);
        heatmap.Weeks[0][0].Date.Should().Be(new DateOnly(2026, 8, 31));
        heatmap.Weeks[0][0].Level.Should().Be(-1);
        heatmap.Weeks[4][6].Date.Should().Be(new DateOnly(2026, 10, 4));
        heatmap.NoSpendDays.Should().Be(0);
        var levels = heatmap.Weeks.SelectMany(w => w).Where(c => c.Level >= 0).Select(c => c.Level).ToList();
        levels.Should().Contain(1).And.Contain(4);
    }

    [Fact]
    public void HalfMonthSplit_ShouldAveragePerMonth()
    {
        var split = SpendingAnalysis.HalfMonthSplit(Expenses.Where(e => e.Category != "Alquiler"), [new DateOnly(2026, 8, 1), new DateOnly(2026, 9, 1)])!;

        split.Months.Should().Be(2);
        split.FirstShare.Should().BeInRange(0.4m, 0.6m);
    }

    [Fact]
    public void RepeatedExpenses_ShouldFlagTheRentAsFixedMonthly()
    {
        var repeated = SpendingAnalysis.RepeatedExpenses(SpendingAnalysis.InRange(Expenses, new DateOnly(2026, 7, 1), new DateOnly(2026, 9, 30)), 10);

        var rent = repeated.Single(r => r.Description == "Alquiler depa");
        rent.FixedMonthly.Should().BeTrue();
        rent.Count.Should().Be(3);
        var metro = repeated.Single(r => r.Description == "Metropolitano");
        metro.FixedMonthly.Should().BeFalse();
        metro.Min.Should().Be(3m);
        repeated[0].Description.Should().Be("Metropolitano");
    }

    [Fact]
    public void FixedPayments_ShouldKeepTheOnesStillBeingCharged()
    {
        List<AnalystExpense> subscriptions =
        [
            Expense(new DateOnly(2026, 7, 15), 44.9m, 5, "Suscripciones", "Netflix"),
            Expense(new DateOnly(2026, 8, 15), 44.9m, 5, "Suscripciones", "Netflix"),
            Expense(new DateOnly(2026, 9, 15), 44.9m, 5, "Suscripciones", "Netflix"),
            Expense(new DateOnly(2026, 7, 3), 30m, 5, "Suscripciones", "Gimnasio"),
            Expense(new DateOnly(2026, 8, 3), 30m, 5, "Suscripciones", "Gimnasio"),
        ];

        var fixedPayments = SpendingAnalysis.FixedPayments([.. Expenses, .. subscriptions], new DateOnly(2026, 9, 1));

        fixedPayments.Select(f => f.Description).Should().Equal("Alquiler depa", "Netflix");
        fixedPayments[1].LastDate.Should().Be(new DateOnly(2026, 9, 15));
    }

    // ---------- Tendencias ----------

    [Fact]
    public void CategoryTrends_ShouldAverageWithoutTheCurrentMonth()
    {
        var trends = SpendingAnalysis.CategoryTrends(Expenses, SpendingAnalysis.MonthRange(Today, 6), new DateOnly(2026, 10, 1));

        var rent = trends.Single(t => t.Name == "Alquiler");
        rent.Average.Should().Be(1200m);
        rent.Change.Should().Be(0m);
        rent.Series.Should().HaveCount(6);
        trends[0].Name.Should().Be("Alquiler");
    }

    [Fact]
    public void BuildMonthBars_ShouldLeaveMonthsBeforeTheFirstExpenseWithoutBar()
    {
        var recent = History(Today, from: new DateOnly(2026, 8, 10));

        var series = SpendingAnalysis.BuildMonthBars(recent, Today, 6, new DateOnly(2026, 8, 1));

        series.Bars.Select(b => b.Total.HasValue).Should().Equal(false, false, false, true, true, true);
        series.Bars[3].Change.Should().BeNull("el mes anterior no tiene datos");
        series.Bars[4].Change.Should().NotBeNull();
        series.Bars[5].IsCurrent.Should().BeTrue();
        series.Bars[5].Change.Should().BeNull("el mes en curso se compara al mismo día, no entero");
        series.Complete.Should().HaveCount(2);
    }

    // ---------- Comparación ----------

    [Fact]
    public void GetComparisonRanges_ShouldCutAnOngoingMonthAtTheSameDay()
    {
        SpendingAnalysis.GetComparisonRanges(AnalysisPeriod.Month, new DateOnly(2026, 10, 1), new DateOnly(2026, 10, 31), Today)
            .Should().Be(new ComparisonRanges(new DateOnly(2026, 10, 1), Today, new DateOnly(2026, 9, 1), new DateOnly(2026, 9, 6), true));
        SpendingAnalysis.GetComparisonRanges(AnalysisPeriod.Month, new DateOnly(2026, 9, 1), new DateOnly(2026, 9, 30), Today)
            .Should().Be(new ComparisonRanges(new DateOnly(2026, 9, 1), new DateOnly(2026, 9, 30), new DateOnly(2026, 8, 1), new DateOnly(2026, 8, 31), false));
        SpendingAnalysis.GetComparisonRanges(AnalysisPeriod.Month, new DateOnly(2026, 3, 1), new DateOnly(2026, 3, 31), new DateOnly(2026, 3, 30))
            .Should().Be(new ComparisonRanges(new DateOnly(2026, 3, 1), new DateOnly(2026, 3, 30), new DateOnly(2026, 2, 1), new DateOnly(2026, 2, 28), true));
        SpendingAnalysis.GetComparisonRanges(AnalysisPeriod.Week, new DateOnly(2026, 10, 5), new DateOnly(2026, 10, 11), Today)
            .Should().Be(new ComparisonRanges(new DateOnly(2026, 10, 5), Today, new DateOnly(2026, 9, 28), new DateOnly(2026, 9, 29), true));
    }

    // ---------- Insights ----------

    [Fact]
    public void BuildInsights_ShouldTalkAboutThePaceFrequencyAndWeekend()
    {
        var insights = SpendingAnalysis.BuildInsights(Expenses, Today, Money);

        insights.Should().Contain(i => i.Kind == InsightKind.Pace);
        insights.Should().Contain(i => i.Kind == InsightKind.Weekend && i.Title.StartsWith("El finde gastas"));
        var food = insights.Single(i => i.Title == "Comida calle: interdiario");
        food.Body.Should().Be("En septiembre gastaste 15 de 30 días, con un ticket promedio de S/18.00.");
        food.CategoryKey.Should().Be("cat:2");
    }

    [Fact]
    public void BuildInsights_ShouldNoticeACategoryThatWentUp()
    {
        List<AnalystExpense> party =
        [
            Expense(new DateOnly(2026, 9, 10), 300m, 3, "Salidas", "Cumpleaños"),
            Expense(new DateOnly(2026, 9, 17), 250m, 3, "Salidas", "Concierto"),
        ];

        var rise = SpendingAnalysis.BuildInsights([.. Expenses, .. party], Today, Money).Single(i => i.Kind == InsightKind.Rise);

        rise.CategoryKey.Should().Be("cat:3");
        rise.Title.Should().MatchRegex(@"^Salidas subió \d+%$");
        rise.Tone.Should().Be(InsightTone.Bad);
    }

    [Fact]
    public void BuildInsights_ShouldAddUpTheFixedPayments()
    {
        List<AnalystExpense> netflix =
        [
            Expense(new DateOnly(2026, 7, 15), 44.9m, 5, "Suscripciones", "Netflix"),
            Expense(new DateOnly(2026, 8, 15), 44.9m, 5, "Suscripciones", "Netflix"),
            Expense(new DateOnly(2026, 9, 15), 44.9m, 5, "Suscripciones", "Netflix"),
        ];

        var fixedInsight = SpendingAnalysis.BuildInsights([.. Expenses, .. netflix], Today, Money).Single(i => i.Kind == InsightKind.Fixed);

        fixedInsight.Title.Should().Be("Tus pagos fijos suman S/1,244.90 al mes");
    }

    [Fact]
    public void BuildInsights_WithoutHistory_ShouldSayNothing()
    {
        SpendingAnalysis.BuildInsights([], Today, Money).Should().BeEmpty();
    }
}
