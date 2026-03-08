using CobraBotPro.Application.Common;
using CobraBotPro.Application.ExpenseServices.CreateExpense.Models;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.ExpenseServices.CreateExpense.RequestAndHandler;

public class CreateExpenseHandler(IExpenseRepository expenseRepository, IUnitOfWork unitOfWork)
    : IRequestHandler<CreateExpenseRequest, CommandResponse<CreateExpenseResponse>>
{
    public async Task<CommandResponse<CreateExpenseResponse>> Handle(CreateExpenseRequest request, CancellationToken cancellationToken)
    {
        Expense expense = Expense.Create(request.Amount, request.Description, request.Date, request.CategoryId);
        Expense created = await expenseRepository.CreateExpenseAsync(expense);
        await unitOfWork.SaveChangesAsync();

        return CommandResponse.Success(new CreateExpenseResponse { ExpenseId = created.Id });
    }
}
