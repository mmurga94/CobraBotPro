using CobraBotPro.Application.BudgetServices.Common;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.Enums;
using FluentAssertions;
using static CobraBotPro.Application.Tests.BudgetServices.BudgetTestData;

namespace CobraBotPro.Application.Tests.BudgetServices;

public class BudgetCalculatorTests
{
    private static readonly BudgetPeriods Periods = new(Today);

    [Fact]
    public void Periods_ShouldUseMondayToSundayWeeksAndTheCalendarMonth()
    {
        Periods.WeekStart.Should().Be(new DateOnly(2026, 11, 30));
        Periods.WeekEnd.Should().Be(new DateOnly(2026, 12, 6));
        Periods.MonthStart.Should().Be(new DateOnly(2026, 12, 1));
        Periods.MonthEnd.Should().Be(new DateOnly(2026, 12, 31));
        Periods.DaysLeftInWeek.Should().Be(5);
        Periods.DaysLeftInMonth.Should().Be(30);
        Periods.From.Should().Be(new DateOnly(2026, 11, 30));
        Periods.To.Should().Be(new DateOnly(2026, 12, 31));
    }

    [Fact]
    public void Pool_ShouldAddTheSpendingOfAllItsCategories()
    {
        var pool = Pool(1, "Comida y salidas", 500m, null, FoodOut, GoingOut);

        var status = BudgetCalculator.Calculate(pool, Categories,
            [Spent(1, 12, FoodOut, 40m), Spent(2, 12, GoingOut, 300m), Spent(2, 12, Taxi, 20m)], [], Periods);

        status.Name.Should().Be("Comida y salidas");
        status.Month.Spent.Should().Be(340m);
        status.Month.Remaining.Should().Be(160m);
        status.Week.Should().BeNull();
    }

    [Fact]
    public void SuperCategory_ShouldCountEveryCategoryInIt()
    {
        var personal = ForSuper(1, PersonalId, "Personales", 1500m);

        var status = BudgetCalculator.Calculate(personal, Categories,
            [Spent(1, 12, FoodOut, 40m), Spent(2, 12, Taxi, 20m), Spent(2, 12, Rent, 1200m)], [], Periods);

        status.Month.Spent.Should().Be(60m);
    }

    [Fact]
    public void Week_ShouldIncludeTheDaysOfThePreviousMonthAndTheMonthShouldNot()
    {
        var food = ForCategory(1, FoodOut, 500m, weekly: 125m);

        var status = BudgetCalculator.Calculate(food, Categories,
            [Spent(30, 11, FoodOut, 100m), Spent(2, 12, FoodOut, 30m), Spent(7, 12, FoodOut, 50m)], [], Periods);

        status.Week!.Spent.Should().Be(130m);
        status.Month.Spent.Should().Be(80m);
    }

    [Fact]
    public void Transfers_ShouldChangeTheMonthAmountOfBothBudgets()
    {
        var food = ForCategory(1, FoodOut, 500m);
        var gifts = ForCategory(2, Gifts, 100m);
        BudgetTransfer[] transfers = [BudgetTransfer.Create(Today, fromBudgetId: 2, toBudgetId: 1, 60m, DateTime.UtcNow)];

        BudgetCalculator.Calculate(food, Categories, [], transfers, Periods).Month.Amount.Should().Be(560m);
        BudgetCalculator.Calculate(gifts, Categories, [], transfers, Periods).Month.Amount.Should().Be(40m);
        food.Amount.Should().Be(500m, "el monto de cada mes no cambia");
    }

    [Fact]
    public void ForeignExpensesWithoutRate_ShouldNotCountButShouldBeFlagged()
    {
        var food = ForCategory(1, FoodOut, 500m);

        var status = BudgetCalculator.Calculate(food, Categories, [Spent(2, 12, FoodOut, null), Spent(2, 12, FoodOut, 10m)], [], Periods);

        status.Month.Spent.Should().Be(10m);
        status.Month.HasUnknown.Should().BeTrue();
    }

    [Fact]
    public void Available_ShouldBeTheSmallerOfWhatIsLeftForTheWeekAndForTheMonth()
    {
        var food = ForCategory(1, FoodOut, 200m, weekly: 125m);

        var fromWeek = BudgetCalculator.Calculate(food, Categories, [Spent(1, 12, FoodOut, 50m)], [], Periods);
        fromWeek.Available.Should().Be((75m, BudgetPeriod.Week));

        // Al mes le quedan 20 aunque a la semana le queden 105: manda el mes.
        var fromMonth = BudgetCalculator.Calculate(food, Categories,
            [Spent(1, 12, FoodOut, 160m), Spent(30, 11, FoodOut, -140m)], [], Periods);
        fromMonth.Available.Should().Be((40m, BudgetPeriod.Month));
    }

    [Fact]
    public void ThisWeek_WithAWeeklyCap_ShouldBeTheCap()
    {
        var food = ForCategory(1, FoodOut, 500m, weekly: 125m);

        var status = BudgetCalculator.Calculate(food, Categories, [Spent(30, 11, FoodOut, 100m)], [], Periods);

        status.ThisWeek.Should().Be(status.Week);
    }

    [Fact]
    public void ThisWeek_WithoutACap_ShouldBeTheShareOfTheMonthForTheDaysOfTheWeekInTheMonth()
    {
        var food = ForCategory(1, FoodOut, 620m);

        // Hoy es miércoles 2: la semana empezó el lunes 30 de noviembre, así que del mes le tocan 6 de sus 31 días.
        var status = BudgetCalculator.Calculate(food, Categories,
            [Spent(30, 11, FoodOut, 50m), Spent(2, 12, FoodOut, 30m)], [], Periods);

        status.ThisWeek.Amount.Should().Be(120m);
        status.ThisWeek.Spent.Should().Be(30m, "lo de noviembre es del presupuesto de noviembre");
        status.ThisWeek.Remaining.Should().Be(90m);
    }

    [Fact]
    public void ThisWeek_WithoutACap_ShouldShareWhatWasLeftWhenTheWeekStarted()
    {
        var food = ForCategory(1, FoodOut, 1000m);
        var periods = new BudgetPeriods(new DateOnly(2026, 12, 16));

        // Al lunes 14 le quedaban 720 para 18 días: 280 para los 7 de la semana, gaste lo que gaste en ella.
        var status = BudgetCalculator.Calculate(food, Categories,
            [Spent(5, 12, FoodOut, 280m), Spent(15, 12, FoodOut, 100m), Spent(16, 12, FoodOut, 50m)], [], periods);

        status.ThisWeek.Amount.Should().Be(280m);
        status.ThisWeek.Spent.Should().Be(150m);
    }

    [Fact]
    public void ThisWeek_WithoutACap_ShouldBeZeroWhenTheMonthWasAlreadySpent()
    {
        var food = ForCategory(1, FoodOut, 300m);
        var periods = new BudgetPeriods(new DateOnly(2026, 12, 16));

        var status = BudgetCalculator.Calculate(food, Categories, [Spent(5, 12, FoodOut, 350m)], [], periods);

        status.ThisWeek.Amount.Should().Be(0m);
    }

    [Fact]
    public void FixedBudget_ShouldNotKeepAWeeklyCap()
    {
        var rent = Budget.CreateForCategory(Rent.Id, 1200m, BudgetKind.Fixed, weeklyAmount: 300m);

        rent.WeeklyAmount.Should().BeNull();
    }
}
