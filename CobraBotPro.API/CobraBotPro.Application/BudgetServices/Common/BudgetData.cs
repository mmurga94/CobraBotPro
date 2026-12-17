using CobraBotPro.Application.Common;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.Enums;
using CobraBotPro.Domain.RepositoryInterfaces;

namespace CobraBotPro.Application.BudgetServices.Common;

/// <param name="LocalCurrency">Para escribir los montos de los avisos.</param>
public record BudgetSnapshot(BudgetPeriods Periods, string LocalCurrency, IReadOnlyList<BudgetStatus> Budgets);

/// <summary>
/// Carga los presupuestos con lo gastado en el mes y la semana de hoy: lo usan "Te queda", los avisos y el
/// analista, así los tres ven los mismos números.
/// </summary>
public class BudgetData(
    IBudgetRepository budgetRepository,
    IBudgetTransferRepository transferRepository,
    IExpenseCategoryRepository categoryRepository,
    IExpenseRepository expenseRepository,
    IUserSettingsRepository userSettingsRepository)
{
    public async Task<BudgetSnapshot> GetAsync(DateOnly today)
    {
        var periods = new BudgetPeriods(today);
        var budgets = (await budgetRepository.GetByUserAsync()).ToList();
        var settings = await userSettingsRepository.GetByUserIdAsync() ?? UserSettings.CreateDefault();
        var localCurrency = settings.LocalCurrency;
        if (budgets.Count == 0) return new BudgetSnapshot(periods, localCurrency.ToString(), []);

        var categories = (await categoryRepository.GetByUserAsync()).ToList();
        var transfers = (await transferRepository.GetByMonthAsync(periods.MonthStart)).ToList();
        var expenses = await LoadExpensesAsync(periods.From, periods.To, localCurrency);

        return new BudgetSnapshot(
            periods,
            localCurrency.ToString(),
            budgets.Select(b => BudgetCalculator.Calculate(b, categories, expenses, transfers, periods)).ToList());
    }

    /// <summary>Misma fecha que muestra la app (la parte de fecha guardada) y mismo monto en moneda local que Analizar.</summary>
    public async Task<List<BudgetExpense>> LoadExpensesAsync(DateOnly from, DateOnly to, Currency localCurrency)
    {
        var expenses = await expenseRepository.GetExpensesByUserAsync(from.ToDateTime(TimeOnly.MinValue), to.ToDateTime(TimeOnly.MinValue));
        return expenses
            .Select(e => new BudgetExpense(DateOnly.FromDateTime(e.Date), e.CategoryId, e.Currency == localCurrency ? e.Amount : e.LocalCurrencyAmount))
            .ToList();
    }

    public async Task<Currency> GetLocalCurrencyAsync()
        => (await userSettingsRepository.GetByUserIdAsync() ?? UserSettings.CreateDefault()).LocalCurrency;
}
