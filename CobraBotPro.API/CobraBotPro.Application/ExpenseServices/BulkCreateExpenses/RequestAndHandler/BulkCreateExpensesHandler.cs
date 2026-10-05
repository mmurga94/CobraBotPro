using CobraBotPro.Application.Services;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.Enums;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.ExpenseServices.BulkCreateExpenses.RequestAndHandler;

public class BulkCreateExpensesHandler(
    IExpenseRepository expenseRepository,
    IExpenseTagRepository tagRepository,
    IUnitOfWork unitOfWork,
    IExchangeRateService exchangeRateService,
    IUserSettingsRepository userSettingsRepository)
    : IRequestHandler<BulkCreateExpensesRequest, Unit>
{
    public async Task<Unit> Handle(BulkCreateExpensesRequest request, CancellationToken cancellationToken)
    {
        var settings = await userSettingsRepository.GetByUserIdAsync() ?? UserSettings.CreateDefault();
        var localCurrency = settings.LocalCurrency;

        var allTagIds = request.Expenses.SelectMany(e => e.TagIds ?? []).Distinct().ToList();
        var tagsById = allTagIds.Count > 0
            ? (await tagRepository.GetByIdsAsync(allTagIds)).ToDictionary(t => t.Id)
            : [];

        var rateCache = new Dictionary<(Currency, DateTime), decimal?>();

        foreach (var item in request.Expenses)
        {
            var currency = Enum.TryParse<Currency>(item.Currency, true, out var parsed) ? parsed : Currency.PEN;

            decimal? exchangeRate = null;
            decimal? localAmount = null;

            if (currency != localCurrency)
            {
                var rateCacheKey = (currency, item.Date.Date);
                if (!rateCache.TryGetValue(rateCacheKey, out exchangeRate))
                {
                    exchangeRate = await exchangeRateService.GetRateAsync(currency.ToString(), localCurrency.ToString(), item.Date, cancellationToken);
                    rateCache[rateCacheKey] = exchangeRate;
                }
                if (exchangeRate.HasValue)
                    localAmount = item.Amount * exchangeRate.Value;
            }

            Expense expense = Expense.Create(item.Amount, item.Description, item.Date, item.CategoryId, currency, item.Detail, exchangeRate, localAmount, item.PaymentMethodId);
            Expense created = await expenseRepository.CreateExpenseAsync(expense);
            foreach (var id in item.TagIds ?? [])
                if (tagsById.TryGetValue(id, out var tag)) created.Tags.Add(tag);
        }

        await unitOfWork.SaveChangesAsync();

        return Unit.Value;
    }
}
