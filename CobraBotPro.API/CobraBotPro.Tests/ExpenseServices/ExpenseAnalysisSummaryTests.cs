using CobraBotPro.Application.ExpenseServices.AskExpenseAnalyst;
using CobraBotPro.Domain.Enums;
using FluentAssertions;

namespace CobraBotPro.Application.Tests.ExpenseServices;

public class ExpenseAnalysisSummaryTests
{
    private static readonly DateOnly Today = new(2026, 10, 15);

    [Fact]
    public void Context_ShouldListCategoriesWithTheirSuperCategory()
    {
        var context = ExpenseAnalysisSummary.Context("PEN", Today, [("Taxi", "Movilidad"), ("Cine", null)], []);

        context.Should().Contain("Hoy es 2026-10-15: día 15 de 31");
        context.Should().Contain("Taxi [Movilidad], Cine.");
        context.Should().NotContain("Medios de pago");
    }

    [Fact]
    public void Context_ShouldListPaymentMethodsWithTheirType()
    {
        // El tipo le dice al modelo qué medios son tarjetas de crédito, para sumarlas si se lo piden.
        var context = ExpenseAnalysisSummary.Context("PEN", Today, [],
            [("Efectivo", PaymentMethodType.Cash), ("Diners Club", PaymentMethodType.CreditCard), ("BBVA ••0000", PaymentMethodType.Card)]);

        context.Should().Contain(
            "Medios de pago del usuario (tipo entre paréntesis): Efectivo (efectivo), Diners Club (tarjeta de crédito), " +
            "BBVA ••0000 (tarjeta, sin saber si es de crédito o de débito).");
    }

    [Fact]
    public void SpendingByPaymentMethod_ShouldTotalEachMethodAndKeepTheOnesWithoutApart()
    {
        var summary = ExpenseAnalysisSummary.SpendingByPaymentMethod(
        [
            new(new DateOnly(2026, 10, 2), "Chifa", "Comida", null, 21m, "Diners Club"),
            new(new DateOnly(2026, 10, 5), "Supermercado", "Casa", null, 180.5m, "Diners Club"),
            new(new DateOnly(2026, 10, 6), "Taxi", "Transporte", null, 12m, "Efectivo"),
            new(new DateOnly(2026, 10, 7), "Menú", "Comida", null, 15m),
        ]);

        summary.Should().Contain("Diners Club: 201.50 en 2 gastos");
        summary.Should().Contain("Efectivo: 12.00 en 1 gastos");
        summary.Should().Contain("Sin medio de pago: 15.00 en 1 gastos");
        summary.Should().Contain("Total del período: 228.50 en 4 gastos");
    }

    [Fact]
    public void ExpenseList_ShouldShowThePaymentMethodWhenThereIsOne()
    {
        var summary = ExpenseAnalysisSummary.ExpenseList(
        [
            new(new DateOnly(2026, 10, 2), "Chifa", "Comida", null, 21m, "Diners Club"),
            new(new DateOnly(2026, 10, 3), "Menú", "Comida", null, 15m),
        ], max: 30);

        summary.Should().Contain("2026-10-02 Chifa: 21.00 (Comida, Diners Club)");
        summary.Should().Contain("2026-10-03 Menú: 15.00 (Comida)");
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

        summary.Should().Contain("Taxi: 3 veces en 2 meses, 27.00 (entre 8.00 y 10.00) (Transporte)");
        summary.Should().NotContain("Cine", "un gasto que aparece una sola vez no es frecuente");
    }

    [Fact]
    public void FrequentExpenses_ShouldRevealFixedMonthlyCharges()
    {
        var summary = ExpenseAnalysisSummary.FrequentExpenses(
        [
            new(new DateOnly(2026, 8, 3), "Netflix", "Suscripciones", null, 44.90m),
            new(new DateOnly(2026, 9, 3), "Netflix", "Suscripciones", null, 44.90m),
            new(new DateOnly(2026, 10, 3), "Netflix", "Suscripciones", null, 44.90m),
        ]);

        summary.Should().Contain("Netflix: 3 veces en 3 meses, 134.70 (siempre 44.90) (Suscripciones)");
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

    // Septiembre 2026: 30 días, empieza en martes; 8 días de fin de semana y 22 entre semana.
    private static readonly DateOnly SeptemberStart = new(2026, 9, 1);
    private static readonly DateOnly SeptemberEnd = new(2026, 9, 30);

    [Fact]
    public void SpendingPatterns_ShouldShowHowOftenACategoryRepeats()
    {
        // Comer fuera un día sí y otro no: los días impares.
        var eatingOut = Enumerable.Range(0, 15)
            .Select(i => new AnalystExpense(new DateOnly(2026, 9, 1 + i * 2), "Menú", "Comida fuera", null, 20m))
            .ToList();

        var summary = ExpenseAnalysisSummary.SpendingPatterns(eatingOut, SeptemberStart, SeptemberEnd);

        // La misma etiqueta que muestra el tab Analizar, junto al dato exacto.
        summary.Should().Contain("Comida fuera: 300.00 en 15 gastos, en 15 de 30 días (interdiario, 1 de cada 2.0 días), ticket promedio 20.00");
    }

    [Fact]
    public void SpendingPatterns_ShouldLeaveLargeIsolatedExpensesOutOfTheWeekdayAverages()
    {
        // El alquiler del martes 1 subiría el promedio de los martes; con el tope (como en el tab Analizar) queda fuera.
        var summary = ExpenseAnalysisSummary.SpendingPatterns(
        [
            new(new DateOnly(2026, 9, 1), "Alquiler", "Casa", null, 1200m),
            new(new DateOnly(2026, 9, 5), "Bar", "Salidas", null, 100m),  // sábado
            new(new DateOnly(2026, 9, 7), "Café", "Salidas", null, 40m),  // lunes
        ], SeptemberStart, SeptemberEnd, largeExpenseThreshold: 500m);

        summary.Should().Contain("Sin 1 gasto(s) grande(s) y aislado(s) (desde 500.00, como Alquiler)");
        summary.Should().Contain("mar 0.00 · 0.00");
        summary.Should().Contain("entre semana 40.00 (1.82 por día) · fin de semana 100.00 (12.50 por día)");
        // Por categoría no se saca nada: el alquiler sigue en su categoría.
        summary.Should().Contain("Casa: 1,200.00 en 1 gastos");
    }

    [Fact]
    public void SpendingPatterns_ShouldCompareWeekendWithWeekdaysPerDay()
    {
        var summary = ExpenseAnalysisSummary.SpendingPatterns(
        [
            new(new DateOnly(2026, 9, 5), "Bar", "Salidas", null, 100m),  // sábado
            new(new DateOnly(2026, 9, 6), "Cine", "Salidas", null, 60m),  // domingo
            new(new DateOnly(2026, 9, 7), "Café", "Salidas", null, 40m),  // lunes
        ], SeptemberStart, SeptemberEnd);

        summary.Should().Contain("entre semana 40.00 (1.82 por día) · fin de semana 160.00 (20.00 por día)");
        summary.Should().Contain("sáb 100.00 · 25.00");
        summary.Should().Contain("por semana: promedio 46.67, la más alta 160.00 (semana del 2026-08-31)");
    }

    [Fact]
    public void SpendingPatterns_ShouldListRepeatedMerchants()
    {
        var summary = ExpenseAnalysisSummary.SpendingPatterns(
        [
            new(new DateOnly(2026, 9, 2), "Rappi", "Delivery", null, 35m),
            new(new DateOnly(2026, 9, 9), "rappi", "Delivery", null, 42m),
            new(new DateOnly(2026, 9, 16), "Rappi", "Delivery", null, 28m),
            new(new DateOnly(2026, 9, 20), "PedidosYa", "Delivery", null, 30m),
        ], SeptemberStart, SeptemberEnd);

        summary.Should().Contain("se repiten: Rappi (3 veces)");
        summary.Should().NotContain("PedidosYa (");
    }

    [Fact]
    public void SpendingPatterns_WithoutExpenses_ShouldSayThereAreNone()
    {
        ExpenseAnalysisSummary.SpendingPatterns([], SeptemberStart, SeptemberEnd)
            .Should().Contain("No hay gastos en el período.");
    }

    [Fact]
    public void Budgets_ShouldShowKindWeeklyCapPoolsAndTransfers()
    {
        var summary = ExpenseAnalysisSummary.Budgets(
            [
                new("Alquiler", "categoría", BudgetKind.Fixed, 1200m, 1200m),
                new("Comida y salidas", "fondo compartido de Comida afuera, Salidas", BudgetKind.Variable, 550m, 320m,
                    Transferred: 50m, WeeklyAmount: 125m, WeekSpent: 140m),
                new("Regalos", "categoría", BudgetKind.Variable, 50m, 0m, Transferred: -50m),
            ]);

        summary.Should().Contain("Alquiler (categoría; fijo): 1,200.00 / 1,200.00");
        summary.Should().Contain("Comida y salidas (fondo compartido de Comida afuera, Salidas; variable): 320.00 / 550.00 (este mes recibió 50.00 de otras partidas) · esta semana 140.00 / 125.00");
        summary.Should().Contain("Regalos (categoría; variable): 0.00 / 50.00 (este mes pasó 50.00 a otras partidas)");
    }

    [Fact]
    public void SavingsGoals_WithoutGoals_ShouldSayThereAreNone()
    {
        ExpenseAnalysisSummary.SavingsGoals([], Today).Should().Contain("no tiene metas de ahorro");
    }

    [Fact]
    public void SavingsGoals_WithTargetDate_ShouldSayHowMuchToSavePerMonthCountingTheCurrentMonth()
    {
        var summary = ExpenseAnalysisSummary.SavingsGoals(
            [new("Carro", 40000m, 10000m, new DateOnly(2027, 3, 1))], Today);

        // De octubre 2026 a marzo 2027 son 6 meses: faltan 30,000 → 5,000 por mes.
        summary.Should().Contain("Carro: 10,000.00 / 40,000.00 (25 %), faltan 30,000.00, para el 2027-03-01 (6 meses contando este): necesita ahorrar 5,000.00 por mes");
    }

    [Fact]
    public void SavingsGoals_ShouldFlagGoalsWithoutDateAndReachedGoals()
    {
        var summary = ExpenseAnalysisSummary.SavingsGoals(
        [
            new("Depa", 100000m, 5000m, null),
            new("Viaje", 3000m, 3200m, new DateOnly(2026, 12, 1)),
        ], Today);

        summary.Should().Contain("Depa: 5,000.00 / 100,000.00 (5 %), faltan 95,000.00, sin fecha objetivo");
        summary.Should().Contain("Viaje: 3,200.00 / 3,000.00 (107 %), meta cumplida");
    }

    [Fact]
    public void SavingsGoals_WithPastTargetDate_ShouldAskForEverythingThisMonth()
    {
        var summary = ExpenseAnalysisSummary.SavingsGoals(
            [new("Laptop", 4000m, 1000m, new DateOnly(2026, 8, 1))], Today);

        summary.Should().Contain("para el 2026-08-01 (ya pasó): necesita ahorrar 3,000.00 por mes");
    }
}
