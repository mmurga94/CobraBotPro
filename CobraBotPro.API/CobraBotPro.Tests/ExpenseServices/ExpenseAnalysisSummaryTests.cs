using CobraBotPro.Application.ExpenseServices.AskExpenseAnalyst;
using FluentAssertions;

namespace CobraBotPro.Application.Tests.ExpenseServices;

public class ExpenseAnalysisSummaryTests
{
    private static readonly DateOnly Today = new(2026, 10, 15);

    [Fact]
    public void Context_ShouldListCategoriesWithTheirSuperCategory()
    {
        var context = ExpenseAnalysisSummary.Context("PEN", Today, [("Taxi", "Movilidad"), ("Cine", null)]);

        context.Should().Contain("Hoy es 2026-10-15: día 15 de 31");
        context.Should().Contain("Taxi [Movilidad], Cine.");
    }

    [Fact]
    public void MonthlySpending_WithoutExpenses_ShouldSayThereAreNone()
    {
        var summary = ExpenseAnalysisSummary.MonthlySpending([], Today, months: 3);

        summary.Should().Contain("No hay gastos registrados en los últimos 3 meses");
    }

    [Fact]
    public void MonthlySpending_ShouldExcludeForeignExpensesWithoutConversionFromTotals()
    {
        var summary = ExpenseAnalysisSummary.MonthlySpending(
        [
            new(new DateOnly(2026, 10, 2), "Almuerzo", "Comida", null, 30m),
            new(new DateOnly(2026, 10, 3), "Netflix", "Suscripciones", null, null),
        ], Today, months: 1);

        summary.Should().Contain("1 gasto(s) en otra moneda sin tipo de cambio");
        summary.Should().Contain("2026-10 (en curso): 30.00 en 1 gastos");
    }

    [Fact]
    public void MonthlySpending_ShouldTotalEachCategoryPerMonth()
    {
        var summary = ExpenseAnalysisSummary.MonthlySpending(
        [
            new(new DateOnly(2026, 10, 2), "Taxi", "Transporte", "Movilidad", 8m),
            new(new DateOnly(2026, 10, 5), "Taxi", "Transporte", "Movilidad", 9.5m),
            new(new DateOnly(2026, 9, 20), "Taxi", "Transporte", "Movilidad", 7m),
        ], Today, months: 3);

        summary.Should().Contain("Transporte [Movilidad]: 2026-10 17.50 | 2026-09 7.00 | 2026-08 0.00");
    }

    [Fact]
    public void FrequentExpenses_ShouldGroupByDescriptionIgnoringCase()
    {
        var summary = ExpenseAnalysisSummary.FrequentExpenses(
        [
            new(new DateOnly(2026, 10, 2), "Taxi", "Transporte", null, 8m),
            new(new DateOnly(2026, 10, 4), "taxi ", "Transporte", null, 9m),
            new(new DateOnly(2026, 9, 1), "TAXI", "Transporte", null, 10m),
            new(new DateOnly(2026, 10, 6), "Cine", "Salidas", null, 25m),
        ]);

        summary.Should().Contain("Taxi: 3 veces, 27.00 (Transporte)");
        summary.Should().NotContain("Cine", "un gasto que aparece una sola vez no es frecuente");
    }

    [Fact]
    public void ExpenseList_ShouldShowTotalOfAllAndOnlyTheLargest()
    {
        var summary = ExpenseAnalysisSummary.ExpenseList(
        [
            new(new DateOnly(2026, 10, 2), "Rappi", "Delivery", null, 35m),
            new(new DateOnly(2026, 10, 4), "PedidosYa", "Delivery", null, 50m),
            new(new DateOnly(2026, 10, 6), "Rappi", "Delivery", null, 20m),
        ], max: 2);

        summary.Should().Contain("3 gastos por 105.00 en total. Los 2 más grandes:");
        summary.Should().Contain("2026-10-04 PedidosYa: 50.00 (Delivery)");
        summary.Should().NotContain("20.00");
    }

    [Fact]
    public void Incomes_WithoutIncomes_ShouldSayThereAreNone()
    {
        var summary = ExpenseAnalysisSummary.Incomes([], Today, months: 6);

        summary.Should().Be("No hay ingresos registrados en los últimos 6 meses.");
    }

    [Fact]
    public void Incomes_ShouldTotalEachMonthAndListEachIncome()
    {
        var summary = ExpenseAnalysisSummary.Incomes(
        [
            new(new DateOnly(2026, 9, 30), "Sueldo", 3500m),
            new(new DateOnly(2026, 9, 12), "Venta bicicleta", 400m),
            new(new DateOnly(2026, 8, 31), "Sueldo", 3500m),
        ], Today, months: 3);

        summary.Should().Contain("2026-10 (en curso): 0.00");
        summary.Should().Contain("2026-09: 3,900.00");
        summary.Should().Contain("2026-08: 3,500.00");
        summary.Should().Contain("2026-09-12 Venta bicicleta: 400.00");
    }

    [Fact]
    public void Budgets_ShouldCompareWithCurrentMonthSpending()
    {
        var summary = ExpenseAnalysisSummary.Budgets(
            [
                new("Supermercado", IsSuperCategory: false, 600m),
                new("Hogar", IsSuperCategory: true, 1000m),
            ],
            [
                new(new DateOnly(2026, 10, 2), "Wong", "Supermercado", "Hogar", 120m),
                new(new DateOnly(2026, 10, 3), "Luz", "Servicios", "Hogar", 80m),
            ]);

        summary.Should().Contain("Supermercado (categoría): 120.00 / 600.00");
        summary.Should().Contain("Hogar (super categoría): 200.00 / 1,000.00");
    }
}
