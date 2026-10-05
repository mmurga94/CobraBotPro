using CobraBotPro.Application.Common;
using MediatR;

namespace CobraBotPro.Application.SavingsGoalServices.DeleteSavingsGoal.RequestAndHandler;

public class DeleteSavingsGoalRequest : IRequest<CommandResponse<Unit>>
{
    public int SavingsGoalId { get; init; }
}
