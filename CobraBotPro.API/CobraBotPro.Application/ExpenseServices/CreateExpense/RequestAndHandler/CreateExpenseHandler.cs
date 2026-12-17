using CobraBotPro.Application.BudgetServices.Common;
using CobraBotPro.Application.Common;
using CobraBotPro.Application.ExpenseServices.CreateExpense.Models;
using CobraBotPro.Application.Services;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.Enums;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.ExpenseServices.CreateExpense.RequestAndHandler;

public class CreateExpenseHandler(
    IExpenseRepository expenseRepository,
    IExpenseTagRepository tagRepository,
    IUnitOfWork unitOfWork,
    IExchangeRateService exchangeRateService,
    IUserSettingsRepository userSettingsRepository,
    BudgetAlertService budgetAlerts)
    : IRequestHandler<CreateExpenseRequest, CommandResponse<CreateExpenseResponse>>
{
    public async Task<CommandResponse<CreateExpenseResponse>> Handle(CreateExpenseRequest request, CancellationToken cancellationToken)
    {
        var currency = Enum.TryParse<Currency>(request.Currency, true, out var parsed) ? parsed : Currency.PEN;

        var settings = await userSettingsRepository.GetByUserIdAsync() ?? UserSettings.CreateDefault();
        var localCurrency = settings.LocalCurrency;

        decimal? exchangeRate = null;
        decimal? localAmount = null;

        if (currency != localCurrency)
        {
            exchangeRate = await exchangeRateService.GetRateAsync(currency.ToString(), localCurrency.ToString(), request.Date, cancellationToken);
            if (exchangeRate.HasValue)
                localAmount = request.Amount * exchangeRate.Value;
        }

        Expense expense = Expense.Create(request.Amount, request.Description, request.Date, request.CategoryId, currency, request.Detail, exchangeRate, localAmount, request.PaymentMethodId);
        Expense created = await expenseRepository.CreateExpenseAsync(expense);

        if (request.TagIds.Any())
        {
            var tags = await tagRepository.GetByIdsAsync(request.TagIds);
            foreach (var tag in tags) created.Tags.Add(tag);
        }

        await unitOfWork.SaveChangesAsync();
        // También los consumos del correo que se confirman: pasan por acá.
        await budgetAlerts.CheckAsync([(created.Date, created.CategoryId)], cancellationToken);

        return CommandResponse.Success(new CreateExpenseResponse { ExpenseId = created.Id });
    }
}
