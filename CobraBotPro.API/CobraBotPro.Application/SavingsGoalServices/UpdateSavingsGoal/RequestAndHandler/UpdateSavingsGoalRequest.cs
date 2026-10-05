using CobraBotPro.Application.Common;
using MediatR;

namespace CobraBotPro.Application.SavingsGoalServices.UpdateSavingsGoal.RequestAndHandler;

public class UpdateSavingsGoalRequest : IRequest<CommandResponse<Unit>>
{
    public int SavingsGoalId { get; init; }
    public string Name { get; init; } = string.Empty;
    public decimal TargetAmount { get; init; }
    public decimal SavedAmount { get; init; }
    public DateTime? TargetDate { get; init; }
}
