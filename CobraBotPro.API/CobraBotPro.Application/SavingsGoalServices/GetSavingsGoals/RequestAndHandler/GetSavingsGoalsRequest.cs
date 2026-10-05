using CobraBotPro.Application.SavingsGoalServices.GetSavingsGoals.Models;
using MediatR;

namespace CobraBotPro.Application.SavingsGoalServices.GetSavingsGoals.RequestAndHandler;

public class GetSavingsGoalsRequest : IRequest<IEnumerable<GetSavingsGoalsResponse>>;
