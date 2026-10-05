using CobraBotPro.Application.Common;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.SavingsGoalServices.DeleteSavingsGoal.RequestAndHandler;

public class DeleteSavingsGoalHandler(ISavingsGoalRepository goalRepository)
    : IRequestHandler<DeleteSavingsGoalRequest, CommandResponse<Unit>>
{
    public async Task<CommandResponse<Unit>> Handle(DeleteSavingsGoalRequest request, CancellationToken cancellationToken)
    {
        await goalRepository.DeleteAsync(request.SavingsGoalId);
        return CommandResponse.Success(Unit.Value);
    }
}
