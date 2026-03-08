using CobraBotPro.Application.Common;
using CobraBotPro.Application.Enums;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.ExpenseServices.DeleteExpense.RequestAndHandler;

public class DeleteExpenseHandler(IExpenseRepository expenseRepository)
    : IRequestHandler<DeleteExpenseRequest, CommandResponse<Unit>>
{
    public async Task<CommandResponse<Unit>> Handle(DeleteExpenseRequest request, CancellationToken cancellationToken)
    {
        await expenseRepository.DeleteExpenseAsync(request.ExpenseId);
        return CommandResponse.Success(Unit.Value);
    }
}
