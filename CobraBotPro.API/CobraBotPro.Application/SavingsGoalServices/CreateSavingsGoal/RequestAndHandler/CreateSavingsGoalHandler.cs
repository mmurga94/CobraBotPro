using CobraBotPro.Application.Common;
using CobraBotPro.Application.SavingsGoalServices.CreateSavingsGoal.Models;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.SavingsGoalServices.CreateSavingsGoal.RequestAndHandler;

public class CreateSavingsGoalHandler(ISavingsGoalRepository goalRepository, IUnitOfWork unitOfWork)
    : IRequestHandler<CreateSavingsGoalRequest, CommandResponse<CreateSavingsGoalResponse>>
{
    public async Task<CommandResponse<CreateSavingsGoalResponse>> Handle(CreateSavingsGoalRequest request, CancellationToken cancellationToken)
    {
        SavingsGoal created = await goalRepository.CreateAsync(
            SavingsGoal.Create(request.Name.Trim(), request.TargetAmount, request.SavedAmount, request.TargetDate));
        await unitOfWork.SaveChangesAsync();

        return CommandResponse.Success(new CreateSavingsGoalResponse { SavingsGoalId = created.Id });
    }
}
