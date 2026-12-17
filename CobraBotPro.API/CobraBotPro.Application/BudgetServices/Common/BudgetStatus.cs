using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.Enums;

namespace CobraBotPro.Application.BudgetServices.Common;

/// <param name="LocalAmount">En moneda local; null si está en otra moneda y no tiene tipo de cambio.</param>
public record BudgetExpense(DateOnly Date, int? CategoryId, decimal? LocalAmount);

/// <summary>Lo gastado contra el tope de un período (mes o semana).</summary>
/// <param name="HasUnknown">Algún gasto en otra moneda sin tipo de cambio quedó fuera del total.</param>
public record BudgetUsage(decimal Amount, decimal Spent, bool HasUnknown)
{
    public decimal Remaining => Amount - Spent;

    /// <summary>Cuánto se usó, de 0 a 1 (más si se pasó). Sin monto, cualquier gasto ya es pasarse.</summary>
    public decimal Ratio => Amount > 0 ? Spent / Amount : Spent > 0 ? 1 : 0;
}

/// <summary>El mes calendario y la semana (lunes a domingo) que contienen a <see cref="Today"/>.</summary>
public record BudgetPeriods(DateOnly Today)
{
    public DateOnly MonthStart => new(Today.Year, Today.Month, 1);
    public DateOnly MonthEnd => MonthStart.AddMonths(1).AddDays(-1);
    public DateOnly WeekStart => Today.AddDays(-(((int)Today.DayOfWeek + 6) % 7));
    public DateOnly WeekEnd => WeekStart.AddDays(6);

    /// <summary>Días que faltan, contando hoy.</summary>
    public int DaysLeftInMonth => MonthEnd.DayNumber - Today.DayNumber + 1;
    public int DaysLeftInWeek => WeekEnd.DayNumber - Today.DayNumber + 1;

    /// <summary>Desde dónde y hasta dónde hay que traer gastos para el mes y la semana (la semana puede cruzar meses).</summary>
    public DateOnly From => WeekStart < MonthStart ? WeekStart : MonthStart;
    public DateOnly To => WeekEnd > MonthEnd ? WeekEnd : MonthEnd;

    /// <summary>La parte de la semana que cae en el mes: en esos días se reparte un presupuesto sin tope semanal.</summary>
    public DateOnly MonthWeekStart => WeekStart < MonthStart ? MonthStart : WeekStart;
    public DateOnly MonthWeekEnd => WeekEnd > MonthEnd ? MonthEnd : WeekEnd;

    public bool InMonth(DateOnly date) => date >= MonthStart && date <= MonthEnd;
    public bool InWeek(DateOnly date) => date >= WeekStart && date <= WeekEnd;
}

/// <summary>Un presupuesto en el mes y la semana de hoy.</summary>
/// <param name="Month">Con el monto del mes: el de siempre más lo que se le movió este mes.</param>
/// <param name="Week">Null si no tiene tope por semana.</param>
/// <param name="ThisWeek">
/// La semana de "Te queda": su tope semanal o, sin él, lo que le toca a esta semana del mes (<see cref="BudgetCalculator.WeekShare"/>).
/// </param>
public record BudgetStatus(
    Budget Budget,
    string Name,
    string Icon,
    string Color,
    IReadOnlySet<int> CategoryIds,
    decimal Transferred,
    BudgetUsage Month,
    BudgetUsage? Week,
    BudgetUsage ThisWeek)
{
    /// <summary>
    /// Lo que de verdad queda para gastar: el tope semanal no sirve de nada si al mes ya no le queda, y al revés.
    /// </summary>
    public (decimal Amount, BudgetPeriod Period) Available =>
        Week is { } week && week.Remaining <= Month.Remaining
            ? (week.Remaining, BudgetPeriod.Week)
            : (Month.Remaining, BudgetPeriod.Month);
}

public static class BudgetCalculator
{
    public const string PoolColor = "#a78bfa";
    public const string PoolIcon = "layers-outline";

    public static string Name(Budget budget) => budget.Category?.Name ?? budget.SuperCategory?.Name ?? budget.Name ?? string.Empty;
    public static string Icon(Budget budget) => budget.Category?.Icon ?? budget.SuperCategory?.Icon ?? budget.Icon ?? PoolIcon;
    public static string Color(Budget budget) => budget.Category?.Color ?? budget.SuperCategory?.Color ?? budget.Color ?? PoolColor;

    /// <summary>Las categorías cuyos gastos cuentan: la suya, las de su super categoría o las del fondo compartido.</summary>
    public static IReadOnlySet<int> CategoryIds(Budget budget, IEnumerable<ExpenseCategory> categories)
    {
        if (budget.CategoryId is { } categoryId) return new HashSet<int> { categoryId };
        if (budget.SuperCategoryId is { } superId)
            return categories.Where(c => c.SuperCategoryId == superId).Select(c => c.Id).ToHashSet();
        return budget.PoolCategories.Select(c => c.Id).ToHashSet();
    }

    /// <summary>Lo que se le movió en el mes: lo que recibió menos lo que dio.</summary>
    public static decimal Transferred(int budgetId, IEnumerable<BudgetTransfer> monthTransfers)
        => monthTransfers.Sum(t => t.ToBudgetId == budgetId ? t.Amount : t.FromBudgetId == budgetId ? -t.Amount : 0);

    public static BudgetUsage Usage(decimal amount, IReadOnlySet<int> categoryIds, IEnumerable<BudgetExpense> expenses, DateOnly from, DateOnly to)
    {
        var inScope = expenses
            .Where(e => e.CategoryId is { } id && categoryIds.Contains(id) && e.Date >= from && e.Date <= to)
            .ToList();
        return new BudgetUsage(amount, inScope.Sum(e => e.LocalAmount ?? 0), inScope.Any(e => e.LocalAmount is null));
    }

    public static BudgetStatus Calculate(
        Budget budget,
        IEnumerable<ExpenseCategory> categories,
        IReadOnlyList<BudgetExpense> expenses,
        IEnumerable<BudgetTransfer> monthTransfers,
        BudgetPeriods periods)
    {
        var categoryIds = CategoryIds(budget, categories);
        var transferred = Transferred(budget.Id, monthTransfers);
        var month = Usage(budget.Amount + transferred, categoryIds, expenses, periods.MonthStart, periods.MonthEnd);
        var week = budget.WeeklyAmount is { } weekly
            ? Usage(weekly, categoryIds, expenses, periods.WeekStart, periods.WeekEnd)
            : null;
        var thisWeek = week ?? WeekShare(month.Amount, categoryIds, expenses, periods);
        return new BudgetStatus(budget, Name(budget), Icon(budget), Color(budget), categoryIds, transferred, month, week, thisWeek);
    }

    /// <summary>
    /// Lo que le toca a esta semana de un presupuesto sin tope semanal: lo que le quedaba al mes cuando empezó la
    /// semana, repartido por igual entre los días que le faltaban, por los días de la semana que caen en el mes. Lo
    /// que se gasta en la semana no lo cambia: se gasta contra él.
    /// </summary>
    public static BudgetUsage WeekShare(decimal monthAmount, IReadOnlySet<int> categoryIds, IReadOnlyList<BudgetExpense> expenses, BudgetPeriods periods)
    {
        var from = periods.MonthWeekStart;
        var to = periods.MonthWeekEnd;
        var before = from > periods.MonthStart
            ? Usage(0, categoryIds, expenses, periods.MonthStart, from.AddDays(-1)).Spent
            : 0;
        var weekDays = to.DayNumber - from.DayNumber + 1;
        var daysLeft = periods.MonthEnd.DayNumber - from.DayNumber + 1;
        var share = Math.Round(Math.Max(monthAmount - before, 0) * weekDays / daysLeft, 2);
        return Usage(share, categoryIds, expenses, from, to);
    }
}
