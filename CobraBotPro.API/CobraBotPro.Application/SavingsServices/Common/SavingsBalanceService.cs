using CobraBotPro.Application.Common;
using CobraBotPro.Domain.RepositoryInterfaces;

namespace CobraBotPro.Application.SavingsServices.Common;

/// <summary>Carga los ingresos y gastos desde el ahorro inicial y calcula el ahorro total.</summary>
public class SavingsBalanceService(
    IUserSettingsRepository userSettingsRepository,
    IIncomeRepository incomeRepository,
    IExpenseRepository expenseRepository)
{
    /// <summary>Null si el usuario todavía no puso su ahorro inicial.</summary>
    public async Task<SavingsBalance?> GetAsync()
    {
        var settings = await userSettingsRepository.GetByUserIdAsync();
        if (settings?.InitialSavings is not { } initialAmount || settings.SavingsStartDate is not { } startDateTime)
            return null;

        var today = PeruClock.Today;
        var startDate = DateOnly.FromDateTime(startDateTime);
        var from = startDate.ToDateTime(TimeOnly.MinValue);
        var to = today.ToDateTime(TimeOnly.MinValue);

        var incomes = await incomeRepository.GetByUserAsync(from, to);
        var expenses = await expenseRepository.GetExpensesByUserAsync(from, to);

        // Misma fecha que muestra la app (la parte de fecha guardada) y mismo monto en moneda local que el analista.
        return SavingsBalance.Calculate(
            initialAmount,
            startDate,
            today,
            incomes.Select(i => (DateOnly.FromDateTime(i.Date), i.Amount)),
            expenses.Select(e => (DateOnly.FromDateTime(e.Date), e.Currency == settings.LocalCurrency ? e.Amount : e.LocalCurrencyAmount)));
    }
}
