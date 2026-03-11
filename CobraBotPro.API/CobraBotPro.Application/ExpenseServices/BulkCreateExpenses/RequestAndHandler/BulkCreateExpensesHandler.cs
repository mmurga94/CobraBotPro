using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.Enums;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.ExpenseServices.BulkCreateExpenses.RequestAndHandler;

public class BulkCreateExpensesHandler(IExpenseRepository expenseRepository, IUnitOfWork unitOfWork)
    : IRequestHandler<BulkCreateExpensesRequest, Unit>
{
    public async Task<Unit> Handle(BulkCreateExpensesRequest request, CancellationToken cancellationToken)
    {
        foreach (var item in request.Expenses)
        {
            var currency = Enum.TryParse<Currency>(item.Currency, true, out var parsed) ? parsed : Currency.PEN;
            Expense expense = Expense.Create(item.Amount, item.Description, item.Date, item.CategoryId, currency, item.Detail);
            await expenseRepository.CreateExpenseAsync(expense);
        }

        await unitOfWork.SaveChangesAsync();

        return Unit.Value;
    }
}
