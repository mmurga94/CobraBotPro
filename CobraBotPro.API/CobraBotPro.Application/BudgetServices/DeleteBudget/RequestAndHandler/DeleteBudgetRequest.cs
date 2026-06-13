using CobraBotPro.Application.Common;
using MediatR;

namespace CobraBotPro.Application.BudgetServices.DeleteBudget.RequestAndHandler;

public class DeleteBudgetRequest : IRequest<CommandResponse<Unit>>
{
    public int BudgetId { get; init; }
}
