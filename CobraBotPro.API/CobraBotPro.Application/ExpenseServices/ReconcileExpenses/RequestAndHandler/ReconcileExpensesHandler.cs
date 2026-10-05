using CobraBotPro.Application.ExpenseServices.ReconcileExpenses.Models;
using CobraBotPro.Application.Services;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.Enums;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.ExpenseServices.ReconcileExpenses.RequestAndHandler;

public class ReconcileExpensesHandler(
    IExpenseRepository expenseRepository,
    IUnitOfWork unitOfWork,
    IExchangeRateService exchangeRateService,
    IUserSettingsRepository userSettingsRepository)
    : IRequestHandler<ReconcileExpensesRequest, ReconcileExpensesResponse>
{
    public async Task<ReconcileExpensesResponse> Handle(ReconcileExpensesRequest request, CancellationToken cancellationToken)
    {
        var settings = await userSettingsRepository.GetByUserIdAsync() ?? UserSettings.CreateDefault();
        var localCurrency = settings.LocalCurrency;

        var expenses = await expenseRepository.GetUnreconciledExpensesAsync();
        var toReconcile = expenses.Where(e => e.Currency != localCurrency).ToList();

        var rateCache = new Dictionary<(Currency, DateTime), decimal?>();
        int reconciledCount = 0;

        foreach (var expense in toReconcile)
        {
            var rateCacheKey = (expense.Currency, expense.Date.Date);
            if (!rateCache.TryGetValue(rateCacheKey, out var exchangeRate))
            {
                exchangeRate = await exchangeRateService.GetRateAsync(expense.Currency.ToString(), localCurrency.ToString(), expense.Date, cancellationToken);
                rateCache[rateCacheKey] = exchangeRate;
            }

            if (!exchangeRate.HasValue)
                continue;

            var localAmount = expense.Amount * exchangeRate.Value;
            expense.Update(expense.Amount, expense.Description, expense.Date, expense.CategoryId, expense.PaymentMethodId, expense.Currency, expense.Detail, exchangeRate, localAmount);
            reconciledCount++;
        }

        await unitOfWork.SaveChangesAsync();

        return new ReconcileExpensesResponse(reconciledCount);
    }
}
