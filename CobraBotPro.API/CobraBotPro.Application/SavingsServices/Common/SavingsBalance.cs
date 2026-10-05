namespace CobraBotPro.Application.SavingsServices.Common;

public record SavingsMonth(DateOnly Month, decimal Incomes, decimal Expenses)
{
    public decimal Net => Incomes - Expenses;
}

/// <summary>
/// Ahorro total: lo que tenía al empezar a contar más los ingresos y menos los gastos desde
/// <see cref="StartDate"/> (incluida) hasta hoy. Las cuotas con fecha futura no cuentan todavía.
/// </summary>
/// <param name="ExcludedExpenses">Gastos en otra moneda sin tipo de cambio: no se pueden restar.</param>
/// <param name="Months">Del mes en curso hacia atrás, hasta el mes de inicio.</param>
public record SavingsBalance(
    decimal InitialAmount,
    DateOnly StartDate,
    decimal Incomes,
    decimal Expenses,
    int ExcludedExpenses,
    IReadOnlyList<SavingsMonth> Months)
{
    public decimal Total => InitialAmount + Incomes - Expenses;

    public static SavingsBalance Calculate(
        decimal initialAmount,
        DateOnly startDate,
        DateOnly today,
        IEnumerable<(DateOnly Date, decimal Amount)> incomes,
        IEnumerable<(DateOnly Date, decimal? LocalAmount)> expenses)
    {
        var countedIncomes = incomes.Where(i => i.Date >= startDate && i.Date <= today).ToList();
        var inPeriod = expenses.Where(e => e.Date >= startDate && e.Date <= today).ToList();
        var countedExpenses = inPeriod.Where(e => e.LocalAmount.HasValue).Select(e => (e.Date, Amount: e.LocalAmount!.Value)).ToList();

        var months = new List<SavingsMonth>();
        var firstMonth = new DateOnly(startDate.Year, startDate.Month, 1);
        for (var month = new DateOnly(today.Year, today.Month, 1); month >= firstMonth; month = month.AddMonths(-1))
        {
            months.Add(new SavingsMonth(
                month,
                countedIncomes.Where(i => InMonth(i.Date, month)).Sum(i => i.Amount),
                countedExpenses.Where(e => InMonth(e.Date, month)).Sum(e => e.Amount)));
        }

        return new SavingsBalance(
            initialAmount,
            startDate,
            countedIncomes.Sum(i => i.Amount),
            countedExpenses.Sum(e => e.Amount),
            inPeriod.Count - countedExpenses.Count,
            months);
    }

    private static bool InMonth(DateOnly date, DateOnly month) => date.Year == month.Year && date.Month == month.Month;
}
