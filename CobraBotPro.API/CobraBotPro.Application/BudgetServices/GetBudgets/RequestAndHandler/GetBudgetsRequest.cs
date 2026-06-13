using CobraBotPro.Application.BudgetServices.GetBudgets.Models;
using MediatR;

namespace CobraBotPro.Application.BudgetServices.GetBudgets.RequestAndHandler;

public class GetBudgetsRequest : IRequest<IEnumerable<GetBudgetsResponse>>
{
}
