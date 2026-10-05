using System.Text;
using CobraBotPro.Application.Common;
using CobraBotPro.Application.SavingsServices.Common;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;

namespace CobraBotPro.Application.ExpenseServices.AskExpenseAnalyst;

/// <summary>
/// Datos que consulta el analista con sus herramientas (ExpenseAnalystTools): el modelo decide qué
/// mirar y de cuántos meses. Devuelve texto ya agregado (ver <see cref="ExpenseAnalysisSummary"/>).
/// Scoped: los settings y las categorías se cargan una vez por pregunta aunque haya varias consultas.
/// </summary>
public class ExpenseAnalystData(
    IExpenseRepository expenseRepository,
    IExpenseCategoryRepository categoryRepository,
    IBudgetRepository budgetRepository,
    IIncomeRepository incomeRepository,
    IPaymentMethodRepository paymentMethodRepository,
    ISavingsGoalRepository savingsGoalRepository,
    SavingsBalanceService savingsBalanceService,
    IUserSettingsRepository userSettingsRepository)
{
    /// <summary>Tope de meses por consulta: el modelo pide el período, pero no puede traer todo el historial.</summary>
    public const int MaxMonths = 24;
    private const int MaxListedExpenses = 30;

    // Lo que mira la consulta rápida "¿puedo gastar?": el mes en curso contra los 3 anteriores, y los
    // hábitos de los últimos 2 meses (cada cuánto y cuánto gasta en cada categoría).
    private const int SpendCheckMonths = 4;
    private const int SpendCheckPatternDays = 60;

    private readonly DateOnly today = PeruClock.Today;
    private UserSettings? settings;
    private Dictionary<int, ExpenseCategory>? categories;

    public async Task<string> GetContextAsync()
    {
        var (userSettings, userCategories) = await LoadUserDataAsync();
        var paymentMethods = await paymentMethodRepository.GetByUserAsync();
        return ExpenseAnalysisSummary.Context(
            userSettings.LocalCurrency.ToString(),
            today,
            userCategories.Values.Select(c => (c.Name, c.SuperCategory?.Name)),
            paymentMethods.Select(m => (m.Name, m.Type)));
    }

    public async Task<string> GetMonthlySpendingAsync(int months)
    {
        months = Math.Clamp(months, 1, MaxMonths);
        var expenses = await LoadExpensesAsync(MonthStart(months), today);
        return ExpenseAnalysisSummary.MonthlySpending(expenses, today, months);
    }

    public async Task<string> GetFrequentExpensesAsync(int months)
    {
        months = Math.Clamp(months, 1, MaxMonths);
        return ExpenseAnalysisSummary.FrequentExpenses(await LoadExpensesAsync(MonthStart(months), today));
    }

    public async Task<string> GetExpensesAsync(DateOnly from, DateOnly to, string? category, string? search, string? paymentMethod)
    {
        if (from < to.AddMonths(-MaxMonths)) from = to.AddMonths(-MaxMonths);

        var expenses = (await LoadExpensesAsync(from, to))
            .Where(e => IsInCategory(e, category))
            .Where(e => IsPaidWith(e, paymentMethod))
            .Where(e => string.IsNullOrWhiteSpace(search) ||
                        e.Description.Contains(search.Trim(), StringComparison.OrdinalIgnoreCase))
            .ToList();

        return ExpenseAnalysisSummary.ExpenseList(expenses, MaxListedExpenses);
    }

    public async Task<string> GetSpendingPatternsAsync(DateOnly from, DateOnly to, string? category)
    {
        // Hasta hoy: las cuotas futuras todavía no son un hábito de gasto.
        if (to > today) to = today;
        if (from < to.AddMonths(-MaxMonths)) from = to.AddMonths(-MaxMonths);
        if (from > to) return "El período no tiene días hasta hoy.";

        var expenses = (await LoadExpensesAsync(from, to)).Where(e => IsInCategory(e, category)).ToList();
        return ExpenseAnalysisSummary.SpendingPatterns(expenses, from, to);
    }

    public async Task<string> GetSpendingByPaymentMethodAsync(DateOnly from, DateOnly to)
    {
        if (from < to.AddMonths(-MaxMonths)) from = to.AddMonths(-MaxMonths);
        return ExpenseAnalysisSummary.SpendingByPaymentMethod(await LoadExpensesAsync(from, to));
    }

    private static bool IsInCategory(AnalystExpense expense, string? category)
        => string.IsNullOrWhiteSpace(category) ||
           string.Equals(expense.Category ?? ExpenseAnalysisSummary.NoCategory, category.Trim(), StringComparison.OrdinalIgnoreCase);

    private static bool IsPaidWith(AnalystExpense expense, string? paymentMethod)
        => string.IsNullOrWhiteSpace(paymentMethod) ||
           string.Equals(expense.PaymentMethod ?? ExpenseAnalysisSummary.NoPaymentMethod, paymentMethod.Trim(), StringComparison.OrdinalIgnoreCase);

    public async Task<string> GetBudgetsAsync()
    {
        var budgets = (await budgetRepository.GetByUserAsync())
            .Select(b => new AnalystBudget(b.Category?.Name ?? b.SuperCategory!.Name, b.SuperCategoryId.HasValue, b.Amount))
            .ToList();

        return ExpenseAnalysisSummary.Budgets(budgets, await LoadExpensesAsync(MonthStart(1), today));
    }

    public async Task<string> GetIncomesAsync(int months)
    {
        months = Math.Clamp(months, 1, MaxMonths);
        var incomes = await incomeRepository.GetByUserAsync(MonthStart(months).ToDateTime(TimeOnly.MinValue), today.ToDateTime(TimeOnly.MinValue));

        return ExpenseAnalysisSummary.Incomes(
            incomes.Select(i => new AnalystIncome(DateOnly.FromDateTime(i.Date), i.Description, i.Amount)).ToList(),
            today,
            months);
    }

    /// <summary>Ahorro total (si lo registró) y metas de ahorro.</summary>
    public async Task<string> GetSavingsAsync()
    {
        var goals = await savingsGoalRepository.GetByUserAsync();

        return ExpenseAnalysisSummary.TotalSavings(await savingsBalanceService.GetAsync()) + "\n" + ExpenseAnalysisSummary.SavingsGoals(
            goals.Select(g => new AnalystSavingsGoal(
                g.Name,
                g.TargetAmount,
                g.SavedAmount,
                g.TargetDate is { } date ? DateOnly.FromDateTime(date) : null)).ToList(),
            today);
    }

    /// <summary>
    /// Todo lo que necesita la consulta rápida "¿puedo gastar?" de una vez, sin herramientas: así el
    /// modelo responde en una sola llamada. Son las mismas secciones que consultan las herramientas.
    /// </summary>
    public async Task<string> GetSpendCheckDataAsync()
    {
        var expenses = await LoadExpensesAsync(MonthStart(SpendCheckMonths), today);
        var patternsFrom = today.AddDays(-(SpendCheckPatternDays - 1));
        var budgets = (await budgetRepository.GetByUserAsync())
            .Select(b => new AnalystBudget(b.Category?.Name ?? b.SuperCategory!.Name, b.SuperCategoryId.HasValue, b.Amount))
            .ToList();

        var sb = new StringBuilder();
        sb.AppendLine("GASTOS DE HOY");
        sb.AppendLine(ExpenseAnalysisSummary.ExpenseList(expenses.Where(e => e.Date == today).ToList(), MaxListedExpenses));
        sb.AppendLine("GASTO POR MES");
        sb.AppendLine(ExpenseAnalysisSummary.MonthlySpending(expenses, today, SpendCheckMonths));
        sb.AppendLine($"HÁBITOS DE LOS ÚLTIMOS {SpendCheckPatternDays} DÍAS");
        sb.AppendLine(ExpenseAnalysisSummary.SpendingPatterns(expenses.Where(e => e.Date >= patternsFrom).ToList(), patternsFrom, today));
        sb.AppendLine("PRESUPUESTOS");
        sb.AppendLine(ExpenseAnalysisSummary.Budgets(budgets, expenses.Where(e => e.Date >= MonthStart(1)).ToList()));
        sb.AppendLine("INGRESOS");
        sb.AppendLine(await GetIncomesAsync(SpendCheckMonths));
        sb.AppendLine("AHORRO Y METAS");
        sb.AppendLine(await GetSavingsAsync());
        return sb.ToString();
    }

    private DateOnly MonthStart(int months) => new DateOnly(today.Year, today.Month, 1).AddMonths(-(months - 1));

    private async Task<List<AnalystExpense>> LoadExpensesAsync(DateOnly from, DateOnly to)
    {
        var (userSettings, userCategories) = await LoadUserDataAsync();
        var expenses = await expenseRepository.GetExpensesByUserAsync(from.ToDateTime(TimeOnly.MinValue), to.ToDateTime(TimeOnly.MinValue));

        return expenses.Select(e =>
        {
            var category = e.CategoryId is { } id ? userCategories.GetValueOrDefault(id) : null;
            return new AnalystExpense(
                // Misma fecha que muestra la app (la parte de fecha guardada), no convertida de zona.
                DateOnly.FromDateTime(e.Date),
                e.Description,
                category?.Name,
                category?.SuperCategory?.Name,
                e.Currency == userSettings.LocalCurrency ? e.Amount : e.LocalCurrencyAmount,
                e.PaymentMethod?.Name);
        }).ToList();
    }

    private async Task<(UserSettings Settings, Dictionary<int, ExpenseCategory> Categories)> LoadUserDataAsync()
    {
        settings ??= await userSettingsRepository.GetByUserIdAsync() ?? UserSettings.CreateDefault();
        categories ??= (await categoryRepository.GetByUserAsync()).ToDictionary(c => c.Id);
        return (settings, categories);
    }
}
