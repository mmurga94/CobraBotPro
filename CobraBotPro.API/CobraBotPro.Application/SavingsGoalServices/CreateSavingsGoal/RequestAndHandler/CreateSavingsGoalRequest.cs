using CobraBotPro.Application.Common;
using CobraBotPro.Application.SavingsGoalServices.CreateSavingsGoal.Models;
using MediatR;

namespace CobraBotPro.Application.SavingsGoalServices.CreateSavingsGoal.RequestAndHandler;

public class CreateSavingsGoalRequest : IRequest<CommandResponse<CreateSavingsGoalResponse>>
{
    public string Name { get; init; } = string.Empty;
    public decimal TargetAmount { get; init; }
    public decimal SavedAmount { get; init; }
    public DateTime? TargetDate { get; init; }
}
