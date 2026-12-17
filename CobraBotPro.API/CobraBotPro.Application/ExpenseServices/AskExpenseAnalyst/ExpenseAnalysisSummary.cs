using System.Globalization;
using System.Text;
using CobraBotPro.Application.ExpenseServices.Analysis;
using CobraBotPro.Application.SavingsServices.Common;
using CobraBotPro.Domain.Enums;

namespace CobraBotPro.Application.ExpenseServices.AskExpenseAnalyst;

/// <param name="LocalAmount">Monto en moneda local; null si está en otra moneda y no tiene tipo de cambio.</param>
/// <param name="PaymentMethod">Nombre del medio de pago; null si el gasto no lo tiene (es opcional).</param>
/// <param name="CategoryId">Para el tab Analizar (agrupar y abrir el detalle); el analista usa los nombres.</param>
public record AnalystExpense(
    DateOnly Date,
    string Description,
    string? Category,
    string? SuperCategory,
    decimal? LocalAmount,
    string? PaymentMethod = null,
    int? CategoryId = null,
    string? CategoryColor = null,
    string? CategoryIcon = null,
    int? SuperCategoryId = null);

/// <param name="Scope">"categoría", "super categoría" o "fondo compartido de X, Y".</param>
/// <param name="MonthAmount">El monto de este mes, con lo que se movió (<paramref name="Transferred"/>).</param>
/// <param name="WeeklyAmount">Null sin tope por semana.</param>
public record AnalystBudget(
    string Name,
    string Scope,
    BudgetKind Kind,
    decimal MonthAmount,
    decimal MonthSpent,
    decimal Transferred = 0,
    decimal? WeeklyAmount = null,
    decimal WeekSpent = 0);

/// <param name="Amount">Siempre en moneda local: los ingresos se registran así.</param>
public record AnalystIncome(DateOnly Date, string Description, decimal Amount);

/// <param name="TargetAmount">En moneda local, igual que <paramref name="SavedAmount"/>.</param>
public record AnalystSavingsGoal(string Name, decimal TargetAmount, decimal SavedAmount, DateOnly? TargetDate);

/// <summary>
/// Texto que reciben el analista (contexto base) y sus herramientas (cada sección). Va agregado (por
/// mes, categoría y descripción) en vez de gasto por gasto: entra en pocas líneas aunque haya cientos
/// de gastos, y el modelo no tiene que sumar (donde suele equivocarse).
/// </summary>
public static class ExpenseAnalysisSummary
{
    public const string NoCategory = "Sin categoría";
    public const string NoPaymentMethod = "Sin medio de pago";
    private const int TopFrequent = 15;
    private const int TopPatternCategories = 8;
    private static readonly string[] WeekdayNames = ["lun", "mar", "mié", "jue", "vie", "sáb", "dom"];
    private const int MaxListedIncomes = 40;
    private const int MaxSavingsMonths = 12;

    public static string Context(
        string localCurrency,
        DateOnly today,
        IEnumerable<(string Name, string? SuperCategory)> categories,
        IEnumerable<(string Name, PaymentMethodType Type)> paymentMethods)
    {
        var categoryNames = categories.Select(c => c.SuperCategory is null ? c.Name : $"{c.Name} [{c.SuperCategory}]").ToList();
        var paymentMethodNames = paymentMethods.Select(m => $"{m.Name} ({TypeLabel(m.Type)})").ToList();

        var sb = new StringBuilder();
        sb.AppendLine($"Moneda local: {localCurrency}. Los montos que devuelven las herramientas están en {localCurrency}.");
        sb.AppendLine($"Hoy es {Day(today)}: día {today.Day} de {DateTime.DaysInMonth(today.Year, today.Month)}, el mes en curso está incompleto.");
        sb.AppendLine(categoryNames.Count == 0
            ? "El usuario todavía no tiene categorías."
            : $"Categorías del usuario (super categoría entre corchetes): {string.Join(", ", categoryNames)}.");
        if (paymentMethodNames.Count > 0)
            sb.AppendLine($"Medios de pago del usuario (tipo entre paréntesis): {string.Join(", ", paymentMethodNames)}.");
        return sb.ToString();
    }

    /// <summary>
    /// Total por medio de pago. Los gastos sin medio de pago van en su propia línea: es opcional y
    /// muchos gastos cargados a mano no lo tienen, así que el total de una tarjeta puede estar incompleto.
    /// </summary>
    public static string SpendingByPaymentMethod(IReadOnlyList<AnalystExpense> expenses)
    {
        var known = Known(expenses);

        var sb = new StringBuilder();
        AppendUnknownNote(sb, expenses);
        if (known.Count == 0)
        {
            sb.AppendLine("No hay gastos en el período.");
            return sb.ToString();
        }

        foreach (var group in known.GroupBy(e => e.PaymentMethod ?? NoPaymentMethod).OrderByDescending(Total))
            sb.AppendLine($"{group.Key}: {Money(Total(group))} en {group.Count()} gastos");
        sb.AppendLine($"Total del período: {Money(Total(known))} en {known.Count} gastos");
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

    /// <summary>
    /// Gastos con la misma descripción que se repiten: veces, en cuántos meses aparecen, total y si el
    /// monto es fijo. Un monto fijo que vuelve cada mes es una suscripción o un pago recurrente, de los
    /// que se pierden de vista.
    /// </summary>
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
            var months = group.Select(e => (e.Date.Year, e.Date.Month)).Distinct().Count();
            var min = group.Min(e => e.LocalAmount!.Value);
            var max = group.Max(e => e.LocalAmount!.Value);
            var amounts = min == max ? $"siempre {Money(min)}" : $"entre {Money(min)} y {Money(max)}";
            sb.AppendLine($"{first.Description.Trim()}: {group.Count()} veces en {months} {(months == 1 ? "mes" : "meses")}, {Money(Total(group))} ({amounts}) ({first.Category ?? NoCategory})");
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
            sb.AppendLine($"{Day(e.Date)} {e.Description.Trim()}: {Money(e.LocalAmount!.Value)} ({e.Category ?? NoCategory}{(e.PaymentMethod is null ? "" : $", {e.PaymentMethod}")})");
        return sb.ToString();
    }

    /// <summary>
    /// Cada presupuesto contra lo gastado en el mes en curso y, si tiene tope semanal, en la semana (lunes a
    /// domingo). Fijo: se paga sí o sí; variable: se puede recortar.
    /// </summary>
    public static string Budgets(IReadOnlyList<AnalystBudget> budgets)
    {
        if (budgets.Count == 0) return "El usuario no tiene presupuestos.";

        var sb = new StringBuilder();
        sb.AppendLine("Presupuesto: gastado en el mes en curso / presupuesto del mes (fijo = lo paga sí o sí; variable = se puede pasar o no)");
        foreach (var budget in budgets)
        {
            var line = $"{budget.Name} ({budget.Scope}; {(budget.Kind == BudgetKind.Fixed ? "fijo" : "variable")}): {Money(budget.MonthSpent)} / {Money(budget.MonthAmount)}";
            if (budget.Transferred != 0)
                line += budget.Transferred > 0
                    ? $" (este mes recibió {Money(budget.Transferred)} de otras partidas)"
                    : $" (este mes pasó {Money(-budget.Transferred)} a otras partidas)";
            if (budget.WeeklyAmount is { } weekly)
                line += $" · esta semana {Money(budget.WeekSpent)} / {Money(weekly)}";
            sb.AppendLine(line);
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

    /// <summary>
    /// Ahorro total: el inicial más ingresos menos gastos desde que empezó a contar, y cómo viene cada mes.
    /// </summary>
    public static string TotalSavings(SavingsBalance? balance)
    {
        if (balance is null) return "El usuario no registró cuánto tiene ahorrado en total.";

        var sb = new StringBuilder();
        sb.AppendLine($"Ahorro total hoy: {Money(balance.Total)} = ahorro inicial {Money(balance.InitialAmount)} al {Day(balance.StartDate)} + ingresos {Money(balance.Incomes)} - gastos {Money(balance.Expenses)} desde esa fecha.");
        sb.AppendLine("Es un cálculo con lo que registra en la app: si no registra todos sus ingresos o gastos, no es exacto. El mes en curso está incompleto.");
        if (balance.ExcludedExpenses > 0)
            sb.AppendLine($"{balance.ExcludedExpenses} gasto(s) en otra moneda sin tipo de cambio no se restaron.");
        sb.AppendLine("Por mes (ingresos - gastos = neto): " + string.Join(" | ", balance.Months
            .Take(MaxSavingsMonths)
            .Select(m => $"{Month(m.Month)} {Money(m.Incomes)} - {Money(m.Expenses)} = {Money(m.Net)}")));
        return sb.ToString();
    }

    /// <summary>
    /// Cada meta con lo ahorrado, lo que falta y, si tiene fecha, cuánto tendría que ahorrar por mes para
    /// llegar: el modelo no tiene que hacer la cuenta (donde suele equivocarse).
    /// </summary>
    public static string SavingsGoals(IReadOnlyList<AnalystSavingsGoal> goals, DateOnly today)
    {
        if (goals.Count == 0) return "El usuario no tiene metas de ahorro registradas.";

        var sb = new StringBuilder();
        sb.AppendLine("Metas de ahorro: ahorrado / meta. Lo ahorrado lo actualiza el usuario a mano.");
        foreach (var goal in goals)
        {
            var remaining = goal.TargetAmount - goal.SavedAmount;
            var progress = goal.TargetAmount == 0 ? 100 : Math.Round(goal.SavedAmount / goal.TargetAmount * 100);
            var line = $"{goal.Name.Trim()}: {Money(goal.SavedAmount)} / {Money(goal.TargetAmount)} ({progress} %)";

            if (remaining <= 0)
                line += ", meta cumplida";
            else if (goal.TargetDate is not { } targetDate)
                line += $", faltan {Money(remaining)}, sin fecha objetivo";
            else
            {
                // Meses que quedan para ahorrar contando el mes en curso; si la fecha ya pasó, todo va este mes.
                var months = Math.Max((targetDate.Year - today.Year) * 12 + targetDate.Month - today.Month + 1, 1);
                var timing = targetDate < today ? "ya pasó" : $"{months} {(months == 1 ? "mes" : "meses")} contando este";
                line += $", faltan {Money(remaining)}, para el {Day(targetDate)} ({timing}): necesita ahorrar {Money(remaining / months)} por mes";
            }

            sb.AppendLine(line);
        }
        return sb.ToString();
    }

    /// <summary>
    /// Hábitos de gasto en el período: por día de la semana, semana contra fin de semana y, por
    /// categoría, cada cuántos días se repite, el ticket promedio y el gasto por semana. Es lo que
    /// permite consejos sobre hábitos ("comes fuera 1 de cada 2 días") en vez de repetir totales.
    /// Los números salen de <see cref="SpendingAnalysis"/>, los mismos del tab Analizar: con
    /// <paramref name="largeExpenseThreshold"/>, el gasto por día de la semana va sin los gastos grandes
    /// y aislados (como el alquiler), que mueven el promedio del día en que caen.
    /// </summary>
    public static string SpendingPatterns(IReadOnlyList<AnalystExpense> expenses, DateOnly from, DateOnly to, decimal? largeExpenseThreshold = null)
    {
        var known = Known(expenses);
        var sb = new StringBuilder();
        AppendUnknownNote(sb, expenses);
        if (known.Count == 0)
        {
            sb.AppendLine("No hay gastos en el período.");
            return sb.ToString();
        }

        var days = SpendingAnalysis.DaysBetween(from, to);

        sb.AppendLine($"PERÍODO: {Day(from)} a {Day(to)} ({days} días). Los gastos tienen fecha pero no hora.");
        sb.AppendLine();
        sb.AppendLine("TODO EL GASTO POR DÍA DE LA SEMANA (total · promedio por día)");
        var (kept, large) = SpendingAnalysis.WithoutLarge(known, largeExpenseThreshold);
        if (large.Count > 0)
        {
            var largest = large.MaxBy(e => e.LocalAmount)!;
            sb.AppendLine($"Sin {large.Count} gasto(s) grande(s) y aislado(s) (desde {Money(largeExpenseThreshold!.Value)}, como {largest.Description.Trim()}): mueven el promedio del día en que caen.");
        }
        var week = SpendingAnalysis.GetWeekStats(kept, from, to);
        sb.AppendLine(string.Join(" | ", Enumerable.Range(0, 7)
            .Select(i => $"{WeekdayNames[i]} {Money(week.PerWeekday[i].Total)} · {Money(week.PerWeekday[i].Average)}")));
        sb.AppendLine(WeekSplit(week));

        sb.AppendLine();
        sb.AppendLine("POR CATEGORÍA (las de mayor gasto)");
        var byCategory = known
            .GroupBy(e => e.Category ?? NoCategory)
            .OrderByDescending(Total)
            .Take(TopPatternCategories);
        foreach (var group in byCategory)
        {
            var items = group.ToList();
            var total = Total(items);
            var activeDays = items.Select(e => e.Date).Distinct().Count();
            // La misma etiqueta del tab Analizar ("interdiario") junto al dato exacto.
            var (_, label) = SpendingAnalysis.Frequency(activeDays, days);
            var frequency = activeDays == days
                ? "todos los días"
                : label is null ? $"1 de cada {Ratio(days, activeDays)} días" : $"{label}, 1 de cada {Ratio(days, activeDays)} días";
            sb.AppendLine($"{group.Key}: {Money(total)} en {items.Count} gastos, en {activeDays} de {days} días ({frequency}), ticket promedio {Money(total / items.Count)}");
            sb.AppendLine($"  {WeekSplit(SpendingAnalysis.GetWeekStats(items, from, to))}");

            var busiestWeek = items
                .GroupBy(e => e.Date.AddDays(-SpendingAnalysis.MondayIndex(e.Date)))
                .Select(w => (Start: w.Key, Total: Total(w)))
                .MaxBy(w => w.Total);
            sb.AppendLine($"  por semana: promedio {Money(total / (days / 7m))}, la más alta {Money(busiestWeek.Total)} (semana del {Day(busiestWeek.Start)})");

            var repeated = items
                .GroupBy(e => e.Description.Trim(), StringComparer.OrdinalIgnoreCase)
                .Where(g => g.Count() > 1)
                .OrderByDescending(g => g.Count())
                .Take(3)
                .Select(g => $"{g.Key} ({g.Count()} veces)")
                .ToList();
            if (repeated.Count > 0) sb.AppendLine($"  se repiten: {string.Join(", ", repeated)}");
        }

        return sb.ToString();
    }

    /// <summary>Total y promedio por día entre semana contra fin de semana (sábado y domingo).</summary>
    private static string WeekSplit(WeekStats week)
    {
        var weekTotal = week.PerWeekday.Take(5).Sum(d => d.Total);
        var weekendTotal = week.PerWeekday[5].Total + week.PerWeekday[6].Total;
        return $"entre semana {Money(weekTotal)} ({Money(week.WeekdayAverage)} por día) · fin de semana {Money(weekendTotal)} ({Money(week.WeekendAverage)} por día)";
    }

    private static string Ratio(int days, int activeDays) => ((decimal)days / activeDays).ToString("0.0", CultureInfo.InvariantCulture);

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

    private static string TypeLabel(PaymentMethodType type) => type switch
    {
        PaymentMethodType.Cash => "efectivo",
        PaymentMethodType.CreditCard => "tarjeta de crédito",
        PaymentMethodType.DebitCard => "tarjeta de débito",
        PaymentMethodType.Account => "cuenta bancaria",
        PaymentMethodType.Wallet => "billetera",
        _ => "tarjeta, sin saber si es de crédito o de débito",
    };

    private static string Day(DateOnly date) => date.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);

    private static string Month(DateOnly date) => date.ToString("yyyy-MM", CultureInfo.InvariantCulture);
}
