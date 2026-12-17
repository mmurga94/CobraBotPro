using CobraBotPro.Application.BudgetServices.Common;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.Enums;
using FluentAssertions;
using static CobraBotPro.Application.Tests.BudgetServices.BudgetTestData;

namespace CobraBotPro.Application.Tests.BudgetServices;

public class BudgetAlertRulesTests
{
    private static readonly BudgetPeriods Periods = new(Today);

    private static BudgetSnapshot Snapshot(IEnumerable<BudgetExpense> expenses, params Budget[] budgets)
    {
        var list = expenses.ToList();
        return new BudgetSnapshot(Periods, "PEN", budgets.Select(b => BudgetCalculator.Calculate(b, Categories, list, [], Periods)).ToList());
    }

    private static (DateOnly, int)[] Changed(ExpenseCategory category, int day = 2, int month = 12)
        => [(new DateOnly(2026, month, day), category.Id)];

    [Fact]
    public void ReachingEightyPercentOfTheMonth_ShouldWarnOnce()
    {
        var snapshot = Snapshot([Spent(2, 12, FoodOut, 410m)], ForCategory(1, FoodOut, 500m));

        var decision = BudgetAlertRules.Decide(snapshot, Changed(FoodOut), []);

        decision.Notices.Should().ContainSingle(n => n.Level == 80 && n.Period == BudgetPeriod.Month);
        var (title, body) = BudgetAlertRules.Message(decision.Notices, "PEN");
        title.Should().Be("Comida afuera: ya usaste el 82% del mes");
        body.Should().Be("Te quedan S/90.00 hasta fin de mes.");

        var sent = decision.ToRecord.Select(n => BudgetAlert.Create(1, n.Period, n.PeriodStart, n.Level, DateTime.UtcNow)).ToList();
        BudgetAlertRules.Decide(snapshot, Changed(FoodOut), sent).Notices.Should().BeEmpty();
    }

    [Fact]
    public void JumpingStraightToTheLimit_ShouldSendOnlyTheLimitButRecordBothLevels()
    {
        var snapshot = Snapshot([Spent(2, 12, FoodOut, 130m)], ForCategory(1, FoodOut, 500m, weekly: 125m));

        var decision = BudgetAlertRules.Decide(snapshot, Changed(FoodOut), []);

        decision.Notices.Should().ContainSingle();
        decision.Notices[0].Should().Match<BudgetAlertNotice>(n => n.Level == 100 && n.Period == BudgetPeriod.Week);
        decision.ToRecord.Select(n => (n.Period, n.Level)).Should().BeEquivalentTo([(BudgetPeriod.Week, 80), (BudgetPeriod.Week, 100)]);

        var (title, body) = BudgetAlertRules.Message(decision.Notices, "PEN");
        title.Should().Be("Llegaste a tu límite de Comida afuera de esta semana");
        body.Should().Be("Llevas S/130.00 de S/125.00: te pasaste por S/5.00. Mejor no gastes más en Comida afuera hasta el lunes.");
    }

    [Fact]
    public void FixedBudgets_ShouldNeverWarn()
    {
        var snapshot = Snapshot([Spent(1, 12, Rent, 1200m)], ForCategory(1, Rent, 1200m, BudgetKind.Fixed));

        BudgetAlertRules.Decide(snapshot, Changed(Rent), []).ToRecord.Should().BeEmpty();
    }

    [Fact]
    public void AnExpenseInAnotherCategory_ShouldNotWarnAboutThisBudget()
    {
        var snapshot = Snapshot([Spent(2, 12, Gifts, 95m), Spent(2, 12, Taxi, 10m)], ForCategory(1, Gifts, 100m));

        BudgetAlertRules.Decide(snapshot, Changed(Taxi), []).ToRecord.Should().BeEmpty();
    }

    [Fact]
    public void AnExpenseOfLastMonthInThisWeek_ShouldOnlyCheckTheWeek()
    {
        var snapshot = Snapshot(
            [Spent(30, 11, FoodOut, 110m), Spent(1, 12, FoodOut, 400m)],
            ForCategory(1, FoodOut, 500m, weekly: 600m));

        var decision = BudgetAlertRules.Decide(snapshot, Changed(FoodOut, day: 30, month: 11), []);

        decision.ToRecord.Should().OnlyContain(n => n.Period == BudgetPeriod.Week);
    }

    [Fact]
    public void ThePoolAndItsSuperCategory_ShouldBothWarnInOneMessage()
    {
        var snapshot = Snapshot(
            [Spent(2, 12, FoodOut, 480m), Spent(1, 12, Taxi, 800m)],
            Pool(1, "Comida y salidas", 500m, null, FoodOut, GoingOut),
            ForSuper(2, PersonalId, "Personales", 1500m));

        var decision = BudgetAlertRules.Decide(snapshot, Changed(FoodOut), []);

        decision.Notices.Select(n => n.Status.Name).Should().Equal("Comida y salidas", "Personales");
        var (_, body) = BudgetAlertRules.Message(decision.Notices, "PEN");
        body.Should().EndWith("También: Personales va por el 85% del mes.");
    }

    [Fact]
    public void WhenTheWeekAndTheMonthReachTheSameLevel_ShouldTellTheMonth()
    {
        var snapshot = Snapshot([Spent(2, 12, FoodOut, 200m)], ForCategory(1, FoodOut, 200m, weekly: 150m));

        var decision = BudgetAlertRules.Decide(snapshot, Changed(FoodOut), []);

        decision.Notices.Should().ContainSingle(n => n.Period == BudgetPeriod.Month && n.Level == 100);
        decision.ToRecord.Should().HaveCount(4);
    }
}
