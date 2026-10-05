using CobraBotPro.Application.ExpenseServices.AskExpenseAnalyst;
using CobraBotPro.Application.SavingsServices.Common;
using FluentAssertions;

namespace CobraBotPro.Application.Tests.SavingsServices;

public class SavingsBalanceTests
{
    private static readonly DateOnly Today = new(2026, 10, 15);
    private static readonly DateOnly Start = new(2026, 9, 10);

    [Fact]
    public void Calculate_ShouldAddIncomesAndSubtractExpensesFromTheStartDateIncluded()
    {
        var balance = SavingsBalance.Calculate(1000m, Start, Today,
        [
            (new DateOnly(2026, 9, 9), 500m),   // antes del inicio: ya está en el ahorro inicial
            (new DateOnly(2026, 9, 30), 3000m),
        ],
        [
            (new DateOnly(2026, 9, 10), 200m),  // el día de inicio cuenta
            (new DateOnly(2026, 10, 2), 300m),
        ]);

        balance.Incomes.Should().Be(3000m);
        balance.Expenses.Should().Be(500m);
        balance.Total.Should().Be(3500m);
    }

    [Fact]
    public void Calculate_ShouldIgnoreFutureInstallmentsAndForeignExpensesWithoutConversion()
    {
        var balance = SavingsBalance.Calculate(1000m, Start, Today, [],
        [
            (new DateOnly(2026, 11, 2), 100m),
            (new DateOnly(2026, 10, 3), null),
        ]);

        balance.Expenses.Should().Be(0m);
        balance.ExcludedExpenses.Should().Be(1);
        balance.Total.Should().Be(1000m);
    }

    [Fact]
    public void Calculate_ShouldListEveryMonthFromTheCurrentOneBackToTheStart()
    {
        var balance = SavingsBalance.Calculate(0m, Start, Today,
            [(new DateOnly(2026, 9, 30), 3000m)],
            [(new DateOnly(2026, 10, 2), 300m)]);

        balance.Months.Should().Equal(
            new SavingsMonth(new DateOnly(2026, 10, 1), 0m, 300m),
            new SavingsMonth(new DateOnly(2026, 9, 1), 3000m, 0m));
    }

    [Fact]
    public void TotalSavings_ShouldExplainHowTheTotalIsBuilt()
    {
        var balance = SavingsBalance.Calculate(1000m, Start, Today,
            [(new DateOnly(2026, 9, 30), 3000m)],
            [(new DateOnly(2026, 10, 2), 300m)]);

        var summary = ExpenseAnalysisSummary.TotalSavings(balance);

        summary.Should().Contain("Ahorro total hoy: 3,700.00 = ahorro inicial 1,000.00 al 2026-09-10 + ingresos 3,000.00 - gastos 300.00");
        summary.Should().Contain("2026-10 0.00 - 300.00 = -300.00 | 2026-09 3,000.00 - 0.00 = 3,000.00");
    }

    [Fact]
    public void TotalSavings_WhenNotConfigured_ShouldSaySo()
    {
        ExpenseAnalysisSummary.TotalSavings(null).Should().Contain("no registró cuánto tiene ahorrado");
    }
}
