using CobraBotPro.Application.Common;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.BudgetServices.DeleteBudget.RequestAndHandler;

public class DeleteBudgetHandler(IBudgetRepository budgetRepository)
    : IRequestHandler<DeleteBudgetRequest, CommandResponse<Unit>>
{
    public async Task<CommandResponse<Unit>> Handle(DeleteBudgetRequest request, CancellationToken cancellationToken)
    {
        await budgetRepository.DeleteAsync(request.BudgetId);
        return CommandResponse.Success(Unit.Value);
    }
}
