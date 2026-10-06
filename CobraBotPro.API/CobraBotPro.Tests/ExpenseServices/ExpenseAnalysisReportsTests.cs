using System.Text.Json;
using System.Text.Json.Serialization;
using CobraBotPro.Application.ExpenseServices.Analysis;
using CobraBotPro.Application.ExpenseServices.AskExpenseAnalyst;
using CobraBotPro.Application.ExpenseServices.GetCategoryAnalysis;
using CobraBotPro.Application.ExpenseServices.GetExpenseAnalysis;
using CobraBotPro.Application.ExpenseServices.GetExpenseAnalysis.Models;
using CobraBotPro.Application.ExpenseServices.GetSpendingComparison;
using CobraBotPro.Application.ExpenseServices.GetSpendingComparison.Models;
using CobraBotPro.Domain.Entities;
using FluentAssertions;
using static CobraBotPro.Application.Tests.ExpenseServices.SpendingAnalysisTests;

namespace CobraBotPro.Application.Tests.ExpenseServices;

/// <summary>Las respuestas del tab Analizar (resumen, comparación y detalle) armadas desde los gastos.</summary>
public class ExpenseAnalysisReportsTests
{
    private static readonly DateOnly Today = new(2026, 10, 6);
    private static readonly List<AnalystExpense> Expenses = History(Today);

    // ---------- Resumen del tab ----------

    [Fact]
    public void Overview_ShouldBringTrendsForSixAndTwelveMonthsAndEveryHabitsRange()
    {
        var overview = ExpenseAnalysisOverview.Build(Expenses, unknownCount: 2, Today, "PEN");

        overview.UnknownCount.Should().Be(2);
        overview.Trends.Select(t => t.Months).Should().Equal(6, 12);
        overview.Trends[0].Bars.Should().HaveCount(6);
        overview.Trends[1].Bars.Should().HaveCount(12);
        overview.Trends[1].Bars[^1].IsCurrent.Should().BeTrue();
        overview.Trends[0].Highest.Should().NotBeNull();
        overview.Habits.Select(h => h.Period).Should().Equal(
            HabitsPeriod.CurrentMonth, HabitsPeriod.LastMonth, HabitsPeriod.ThreeMonths, HabitsPeriod.SixMonths);
        overview.Projection.Should().NotBeNull();
        overview.Insights.Should().NotBeEmpty();
    }

    [Fact]
    public void Overview_HabitsShouldUseWholeMonthsAndLeaveTheRentOutOfTheWeekdayAverages()
    {
        var threeMonths = ExpenseAnalysisOverview.Build(Expenses, 0, Today, "PEN").Habits.Single(h => h.Period == HabitsPeriod.ThreeMonths);

        threeMonths.From.Should().Be(new DateOnly(2026, 7, 1));
        threeMonths.To.Should().Be(new DateOnly(2026, 9, 30));
        threeMonths.Days.Should().Be(92);
        threeMonths.Large!.Largest.Should().Be("Alquiler depa");
        threeMonths.Large.Count.Should().Be(3);
        threeMonths.HalfMonth.Should().NotBeNull();
        threeMonths.Frequencies.Should().Contain(f => f.Name == "Comida calle" && f.Label == "interdiario");
        // El alquiler está en pagos fijos, no en lo que más se repite.
        threeMonths.Repeated.Should().NotContain(r => r.Description == "Alquiler depa");
    }

    [Fact]
    public void Overview_ShouldStartTheHabitsAtTheFirstExpense()
    {
        var recent = History(Today, from: new DateOnly(2026, 8, 10));

        var overview = ExpenseAnalysisOverview.Build(recent, 0, Today, "PEN");

        overview.Habits.Single(h => h.Period == HabitsPeriod.SixMonths).From.Should().Be(new DateOnly(2026, 8, 10));
        overview.Trends[0].Bars.Count(b => b.Total is null).Should().Be(3);
    }

    [Fact]
    public void Overview_WithoutExpenses_ShouldStillAnswer()
    {
        var overview = ExpenseAnalysisOverview.Build([], 0, Today, "PEN");

        overview.Insights.Should().BeEmpty();
        overview.Projection.Should().BeNull();
        overview.Trends[0].Average.Should().BeNull();
        overview.Habits.Should().OnlyContain(h => h.ExpenseCount == 0);
    }

    [Fact]
    public void Overview_JsonShouldHaveTheShapeTheAppReads()
    {
        var options = new JsonSerializerOptions(JsonSerializerDefaults.Web) { Converters = { new JsonStringEnumConverter() } };

        var json = JsonSerializer.Serialize(ExpenseAnalysisOverview.Build(Expenses, 0, Today, "PEN"), options);

        json.Should().Contain("\"today\":\"2026-10-06\"");
        json.Should().Contain("\"kind\":\"Pace\"");
        json.Should().Contain("\"period\":\"ThreeMonths\"");
        json.Should().Contain("\"weekdayAverage\":");
        json.Should().Contain("\"month\":\"2026-10-01\"");
        json.Should().Contain("\"fixedPayments\":[{\"description\":\"Alquiler depa\"");
    }

    // ---------- Comparación del Resumen ----------

    [Fact]
    public void Comparison_ForTheCurrentMonth_ShouldCompareAtTheSameDayAndProject()
    {
        var comparison = SpendingComparison.Build(Expenses, AnalysisPeriod.Month, new DateOnly(2026, 10, 1), new DateOnly(2026, 10, 31), Today);

        comparison.Ranges.Partial.Should().BeTrue();
        comparison.Ranges.PreviousTo.Should().Be(new DateOnly(2026, 9, 6));
        comparison.Projection.Should().NotBeNull();
        comparison.MonthlyAverage.Should().BeNull();
        var rent = comparison.Groups.Single(g => g.Key == "cat:1");
        rent.Current.Should().Be(1200m);
        rent.Change.Should().Be(0m);
        // Comida y salidas suman también en su super categoría.
        var personal = comparison.Groups.Single(g => g.Key == "super:9");
        personal.Current.Should().Be(comparison.Groups.Single(g => g.Key == "cat:2").Current + comparison.Groups.Single(g => g.Key == "cat:3").Current);
    }

    [Fact]
    public void Comparison_ForAClosedMonth_ShouldBringTheMonthlyAverage()
    {
        var comparison = SpendingComparison.Build(Expenses, AnalysisPeriod.Month, new DateOnly(2026, 9, 1), new DateOnly(2026, 9, 30), Today);

        comparison.Ranges.Partial.Should().BeFalse();
        comparison.Projection.Should().BeNull();
        comparison.MonthlyAverage.Should().NotBeNull();
        comparison.Previous.Should().Be(SpendingAnalysis.Total(Expenses.Where(e => e.Date.Year == 2026 && e.Date.Month == 8)));
    }

    [Fact]
    public void Comparison_ShouldMarkWhatIsNew()
    {
        List<AnalystExpense> expenses = [Expense(new DateOnly(2026, 10, 2), 80m, 6, "Ropa")];

        var comparison = SpendingComparison.Build(expenses, AnalysisPeriod.Week, new DateOnly(2026, 9, 28), new DateOnly(2026, 10, 4), Today);

        comparison.Groups.Single().Should().Be(new GroupComparison("cat:6", 80m, 0m, null, true));
        comparison.IsNew.Should().BeTrue();
    }

    // ---------- Detalle de categoría ----------

    private static List<ExpenseCategory> Categories()
    {
        var personal = ExpenseSuperCategory.Create("Personales", "#ec4899", "people");
        SetId(personal, 9);
        var rent = ExpenseCategory.Create("Alquiler", "#e879f9", "bed");
        SetId(rent, 1);
        var food = ExpenseCategory.Create("Comida calle", "#a3e635", "fast-food", 9);
        SetId(food, 2);
        food.SuperCategory = personal;
        var going = ExpenseCategory.Create("Salidas", "#f472b6", "wine", 9);
        SetId(going, 3);
        going.SuperCategory = personal;
        return [rent, food, going];
    }

    private static void SetId(object entity, int id) => entity.GetType().GetProperty("Id")!.SetValue(entity, id);

    [Fact]
    public void ResolveScope_ShouldFindCategoriesSuperCategoriesAndTheUncategorized()
    {
        var categories = Categories();

        CategoryAnalysis.ResolveScope("cat:2", categories)!.Subtitle.Should().Be("Personales");
        CategoryAnalysis.ResolveScope("super:9", categories)!.Subtitle.Should().Be("Super categoría · 2 categorías");
        CategoryAnalysis.ResolveScope("none", categories)!.Name.Should().Be("Sin categoría");
        CategoryAnalysis.ResolveScope("cat:99", categories).Should().BeNull();
        CategoryAnalysis.ResolveScope("algo", categories).Should().BeNull();
    }

    [Fact]
    public void Category_ShouldShowTheMonthsTheHabitsAndWhereTheMoneyGoes()
    {
        var scope = CategoryAnalysis.ResolveScope("cat:2", Categories())!;

        var detail = CategoryAnalysis.Build(Expenses, scope, Today);

        detail.Name.Should().Be("Comida calle");
        detail.Ranges.Select(r => r.Months).Should().Equal(6, 12);
        var sixMonths = detail.Ranges[0];
        sixMonths.Bars.Should().HaveCount(6);
        sixMonths.Average.Should().NotBeNull();
        sixMonths.Share.Should().BeInRange(0.01m, 0.5m);
        sixMonths.Rank.Should().Be(3);
        sixMonths.Places.Single().Description.Should().Be("Franquicias uni");
        sixMonths.Biggest!.Amount.Should().Be(18m);
        // Al día 6 la frecuencia se mira en el mes pasado.
        detail.Habits.UsesLastMonth.Should().BeTrue();
        detail.Habits.ReferenceMonth.Should().Be(new DateOnly(2026, 9, 1));
        detail.Habits.Label.Should().Be("interdiario");
        detail.Habits.ActiveDays.Should().Be(15);
        detail.Habits.Strip.Should().HaveCount(30);
        detail.Habits.Strip.Count(d => d.Active).Should().Be(15);
    }

    [Fact]
    public void Category_ForASuperCategory_ShouldAddUpItsCategoriesWithoutRank()
    {
        var scope = CategoryAnalysis.ResolveScope("super:9", Categories())!;

        var detail = CategoryAnalysis.Build(Expenses, scope, Today);

        detail.Ranges[0].Rank.Should().Be(0);
        detail.Pace.Current.Should().Be(SpendingAnalysis.Total(SpendingAnalysis.InRange(Expenses, new DateOnly(2026, 10, 1), Today)
            .Where(e => e.SuperCategoryId == 9)));
        detail.Ranges[0].Week!.WeekendAverage.Should().BeGreaterThan(detail.Ranges[0].Week!.WeekdayAverage);
    }
}
