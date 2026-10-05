using System.Globalization;
using System.Text;

namespace CobraBotPro.Application.ExpenseServices.AskExpenseAnalyst;

/// <param name="LocalAmount">Monto en moneda local; null si está en otra moneda y no tiene tipo de cambio.</param>
public record AnalystExpense(DateOnly Date, string Description, string? Category, string? SuperCategory, decimal? LocalAmount);

public record AnalystBudget(string Name, bool IsSuperCategory, decimal Amount);

/// <param name="Amount">Siempre en moneda local: los ingresos se registran así.</param>
public record AnalystIncome(DateOnly Date, string Description, decimal Amount);

/// <summary>
/// Texto que reciben el analista (contexto base) y sus herramientas (cada sección). Va agregado (por
/// mes, categoría y descripción) en vez de gasto por gasto: entra en pocas líneas aunque haya cientos
/// de gastos, y el modelo no tiene que sumar (donde suele equivocarse).
/// </summary>
public static class ExpenseAnalysisSummary
{
    public const string NoCategory = "Sin categoría";
    private const int TopFrequent = 15;
    private const int MaxListedIncomes = 40;

    public static string Context(string localCurrency, DateOnly today, IEnumerable<(string Name, string? SuperCategory)> categories)
    {
        var categoryNames = categories.Select(c => c.SuperCategory is null ? c.Name : $"{c.Name} [{c.SuperCategory}]").ToList();

        var sb = new StringBuilder();
        sb.AppendLine($"Moneda local: {localCurrency}. Los montos que devuelven las herramientas están en {localCurrency}.");
        sb.AppendLine($"Hoy es {Day(today)}: día {today.Day} de {DateTime.DaysInMonth(today.Year, today.Month)}, el mes en curso está incompleto.");
        sb.AppendLine(categoryNames.Count == 0
            ? "El usuario todavía no tiene categorías."
            : $"Categorías del usuario (super categoría entre corchetes): {string.Join(", ", categoryNames)}.");
        return sb.ToString();
    }

    /// <summary>Total por mes y, dentro de cada mes, por categoría. <paramref name="months"/> cuenta el mes en curso.</summary>
    public static string MonthlySpending(IReadOnlyList<AnalystExpense> expenses, DateOnly today, int months)
    {
        var currentMonth = new DateOnly(today.Year, today.Month, 1);
        var monthStarts = Enumerable.Range(0, months).Select(i => currentMonth.AddMonths(-i)).ToList();
        var known = Known(expenses);

        var sb = new StringBuilder();
        AppendUnknownNote(sb, expenses);
        if (known.Count == 0)
        {
            sb.AppendLine($"No hay gastos registrados en los últimos {months} meses.");
            return sb.ToString();
        }

        sb.AppendLine("TOTAL POR MES");
        foreach (var month in monthStarts)
        {
            var inMonth = known.Where(e => InMonth(e, month)).ToList();
            var label = month == currentMonth ? $"{Month(month)} (en curso)" : Month(month);
            sb.AppendLine($"{label}: {Money(Total(inMonth))} en {inMonth.Count} gastos");
        }

        sb.AppendLine();
        sb.AppendLine("POR CATEGORÍA Y MES (super categoría entre corchetes)");
        var byCategory = known
            .GroupBy(e => (Category: e.Category ?? NoCategory, e.SuperCategory))
            .OrderByDescending(Total);
        foreach (var group in byCategory)
        {
            var name = group.Key.SuperCategory is null ? group.Key.Category : $"{group.Key.Category} [{group.Key.SuperCategory}]";
            var perMonth = monthStarts.Select(m => $"{Month(m)} {Money(Total(group.Where(e => InMonth(e, m))))}");
            sb.AppendLine($"{name}: {string.Join(" | ", perMonth)}");
        }

        return sb.ToString();
    }

    /// <summary>Gastos con la misma descripción que se repiten: veces y total.</summary>
    public static string FrequentExpenses(IReadOnlyList<AnalystExpense> expenses)
    {
        var frequent = Known(expenses)
            .GroupBy(e => e.Description.Trim().ToLowerInvariant())
            .Where(g => g.Count() > 1)
            .OrderByDescending(g => g.Count())
            .ThenByDescending(Total)
            .Take(TopFrequent)
            .ToList();

        if (frequent.Count == 0) return "No hay gastos que se repitan en el período.";

        var sb = new StringBuilder();
        foreach (var group in frequent)
        {
            var first = group.First();
            sb.AppendLine($"{first.Description.Trim()}: {group.Count()} veces, {Money(Total(group))} ({first.Category ?? NoCategory})");
        }
        return sb.ToString();
    }

    /// <summary>Cantidad y total de los gastos, y los <paramref name="max"/> más grandes.</summary>
    public static string ExpenseList(IReadOnlyList<AnalystExpense> expenses, int max)
    {
        var known = Known(expenses);

        var sb = new StringBuilder();
        AppendUnknownNote(sb, expenses);
        if (known.Count == 0)
        {
            sb.AppendLine("No hay gastos que coincidan.");
            return sb.ToString();
        }

        sb.AppendLine(known.Count > max
            ? $"{known.Count} gastos por {Money(Total(known))} en total. Los {max} más grandes:"
            : $"{known.Count} gastos por {Money(Total(known))} en total:");
        foreach (var e in known.OrderByDescending(e => e.LocalAmount).Take(max))
            sb.AppendLine($"{Day(e.Date)} {e.Description.Trim()}: {Money(e.LocalAmount!.Value)} ({e.Category ?? NoCategory})");
        return sb.ToString();
    }

    /// <summary>Cada presupuesto mensual contra lo gastado en el mes en curso.</summary>
    public static string Budgets(IReadOnlyList<AnalystBudget> budgets, IReadOnlyList<AnalystExpense> currentMonthExpenses)
    {
        if (budgets.Count == 0) return "El usuario no tiene presupuestos.";

        var known = Known(currentMonthExpenses);
        var sb = new StringBuilder();
        sb.AppendLine("Presupuesto mensual: gastado en el mes en curso / presupuesto");
        foreach (var budget in budgets)
        {
            var spent = Total(known.Where(e => budget.IsSuperCategory ? e.SuperCategory == budget.Name : e.Category == budget.Name));
            var kind = budget.IsSuperCategory ? "super categoría" : "categoría";
            sb.AppendLine($"{budget.Name} ({kind}): {Money(spent)} / {Money(budget.Amount)}");
        }
        return sb.ToString();
    }

    /// <summary>Ingresos por mes y el detalle de cada uno. <paramref name="months"/> cuenta el mes en curso.</summary>
    public static string Incomes(IReadOnlyList<AnalystIncome> incomes, DateOnly today, int months)
    {
        if (incomes.Count == 0) return $"No hay ingresos registrados en los últimos {months} meses.";

        var currentMonth = new DateOnly(today.Year, today.Month, 1);
        var sb = new StringBuilder();
        sb.AppendLine("TOTAL POR MES");
        for (var i = 0; i < months; i++)
        {
            var month = currentMonth.AddMonths(-i);
            var total = incomes.Where(e => e.Date.Year == month.Year && e.Date.Month == month.Month).Sum(e => e.Amount);
            sb.AppendLine($"{(month == currentMonth ? $"{Month(month)} (en curso)" : Month(month))}: {Money(total)}");
        }

        sb.AppendLine();
        sb.AppendLine(incomes.Count > MaxListedIncomes ? $"DETALLE (los {MaxListedIncomes} más recientes)" : "DETALLE");
        foreach (var income in incomes.OrderByDescending(e => e.Date).Take(MaxListedIncomes))
            sb.AppendLine($"{Day(income.Date)} {income.Description.Trim()}: {Money(income.Amount)}");
        return sb.ToString();
    }

    private static void AppendUnknownNote(StringBuilder sb, IReadOnlyList<AnalystExpense> expenses)
    {
        var unknownCount = expenses.Count(e => !e.LocalAmount.HasValue);
        if (unknownCount > 0)
            sb.AppendLine($"{unknownCount} gasto(s) en otra moneda sin tipo de cambio no están incluidos en los montos.");
    }

    private static List<AnalystExpense> Known(IEnumerable<AnalystExpense> expenses) => expenses.Where(e => e.LocalAmount.HasValue).ToList();

    private static bool InMonth(AnalystExpense e, DateOnly monthStart)
        => e.Date.Year == monthStart.Year && e.Date.Month == monthStart.Month;

    private static decimal Total(IEnumerable<AnalystExpense> expenses) => expenses.Sum(e => e.LocalAmount!.Value);

    private static string Money(decimal amount) => amount.ToString("N2", CultureInfo.InvariantCulture);

    private static string Day(DateOnly date) => date.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);

    private static string Month(DateOnly date) => date.ToString("yyyy-MM", CultureInfo.InvariantCulture);
}
