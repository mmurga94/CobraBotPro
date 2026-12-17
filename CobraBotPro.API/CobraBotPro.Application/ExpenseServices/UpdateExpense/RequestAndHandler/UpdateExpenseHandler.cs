using CobraBotPro.Application.BudgetServices.Common;
using CobraBotPro.Application.Common;
using CobraBotPro.Application.Enums;
using CobraBotPro.Application.Services;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.Enums;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.ExpenseServices.UpdateExpense.RequestAndHandler;

internal class UpdateExpenseHandler(
    IExpenseRepository expenseRepository,
    IExpenseTagRepository tagRepository,
    IUnitOfWork unitOfWork,
    IExchangeRateService exchangeRateService,
    IUserSettingsRepository userSettingsRepository,
    BudgetAlertService budgetAlerts)
    : IRequestHandler<UpdateExpenseRequest, CommandResponse<Unit>>
{
    public async Task<CommandResponse<Unit>> Handle(UpdateExpenseRequest request, CancellationToken cancellationToken)
    {
        var expense = await expenseRepository.GetExpenseByIdAsync(request.ExpenseId);
        if (expense is null)
            return CommandResponse.Failure<Unit>("Gasto no encontrado.", ErrorType.NotFound);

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

        expense.Update(request.Amount, request.Description, request.Date, request.CategoryId, request.PaymentMethodId, currency, request.Detail, exchangeRate, localAmount);

        expense.Tags.Clear();
        var tags = await tagRepository.GetByIdsAsync(request.TagIds);
        foreach (var tag in tags) expense.Tags.Add(tag);

        await unitOfWork.SaveChangesAsync();
        await budgetAlerts.CheckAsync([(expense.Date, expense.CategoryId)], cancellationToken);
        return CommandResponse.Success(Unit.Value);
    }
}
