using System.Runtime.InteropServices;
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
    IUserSettingsRepository userSettingsRepository)
{
    /// <summary>Tope de meses por consulta: el modelo pide el período, pero no puede traer todo el historial.</summary>
    public const int MaxMonths = 24;
    private const int MaxListedExpenses = 30;

    private readonly DateOnly today = DateOnly.FromDateTime(PeruNow());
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

    private static DateTime PeruNow()
    {
        string timeZoneId = RuntimeInformation.IsOSPlatform(OSPlatform.Windows)
            ? "SA Pacific Standard Time"
            : "America/Lima";
        return TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, TimeZoneInfo.FindSystemTimeZoneById(timeZoneId));
    }
}
