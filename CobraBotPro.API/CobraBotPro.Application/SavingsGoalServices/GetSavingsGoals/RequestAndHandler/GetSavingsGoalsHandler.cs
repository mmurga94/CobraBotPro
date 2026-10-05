using CobraBotPro.Application.SavingsGoalServices.GetSavingsGoals.Models;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.SavingsGoalServices.GetSavingsGoals.RequestAndHandler;

public class GetSavingsGoalsHandler(ISavingsGoalRepository goalRepository)
    : IRequestHandler<GetSavingsGoalsRequest, IEnumerable<GetSavingsGoalsResponse>>
{
    public async Task<IEnumerable<GetSavingsGoalsResponse>> Handle(GetSavingsGoalsRequest request, CancellationToken cancellationToken)
    {
        var goals = await goalRepository.GetByUserAsync();

        return goals.Select(g => new GetSavingsGoalsResponse
        {
            Id = g.Id,
            Name = g.Name,
            TargetAmount = g.TargetAmount,
            SavedAmount = g.SavedAmount,
            TargetDate = g.TargetDate,
        });
    }
}
