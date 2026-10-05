using CobraBotPro.Application.Common;
using CobraBotPro.Application.Enums;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.SavingsGoalServices.UpdateSavingsGoal.RequestAndHandler;

public class UpdateSavingsGoalHandler(ISavingsGoalRepository goalRepository, IUnitOfWork unitOfWork)
    : IRequestHandler<UpdateSavingsGoalRequest, CommandResponse<Unit>>
{
    public async Task<CommandResponse<Unit>> Handle(UpdateSavingsGoalRequest request, CancellationToken cancellationToken)
    {
        var goal = await goalRepository.GetByIdAsync(request.SavingsGoalId);
        if (goal is null)
            return CommandResponse.Failure<Unit>("Meta no encontrada.", ErrorType.NotFound);

        goal.Update(request.Name.Trim(), request.TargetAmount, request.SavedAmount, request.TargetDate);
        await unitOfWork.SaveChangesAsync();

        return CommandResponse.Success(Unit.Value);
    }
}
