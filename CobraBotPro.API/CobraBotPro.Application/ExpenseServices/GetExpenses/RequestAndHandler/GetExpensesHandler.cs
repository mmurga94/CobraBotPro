using CobraBotPro.Application.ExpenseServices.GetExpenses.Models;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.ExpenseServices.GetExpenses.RequestAndHandler;

public class GetExpensesHandler(IExpenseRepository expenseRepository)
    : IRequestHandler<GetExpensesRequest, IEnumerable<GetExpensesResponse>>
{
    public async Task<IEnumerable<GetExpensesResponse>> Handle(GetExpensesRequest request, CancellationToken cancellationToken)
    {
        IEnumerable<Expense> expenses = await expenseRepository.GetExpensesByUserAsync(request.StartDate, request.EndDate);

        return expenses.Select(e => new GetExpensesResponse
        {
            Id = e.Id,
            Amount = e.Amount,
            Description = e.Description,
            Date = e.Date,
            CategoryId = e.CategoryId,
            CategoryName = e.Category?.Name,
            CategoryColor = e.Category?.Color,
            CategoryIcon = e.Category?.Icon,
            PaymentMethodId = e.PaymentMethodId,
            PaymentMethodName = e.PaymentMethod?.Name,
            PaymentMethodType = e.PaymentMethod?.Type,
            Currency = e.Currency.ToString(),
            Detail = e.Detail,
            ExchangeRate = e.ExchangeRate,
            LocalCurrencyAmount = e.LocalCurrencyAmount,
            Tags = e.Tags.Select(t => new ExpenseTagItem(t.Id, t.Name, t.Color)),
        });
    }
}
