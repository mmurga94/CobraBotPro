using CobraBotPro.Application.Common;
using MediatR;

namespace CobraBotPro.Application.BudgetServices.UpdateBudget.RequestAndHandler;

public class UpdateBudgetRequest : IRequest<CommandResponse<Unit>>
{
    public int Id { get; init; }
    public decimal Amount { get; init; }
}
