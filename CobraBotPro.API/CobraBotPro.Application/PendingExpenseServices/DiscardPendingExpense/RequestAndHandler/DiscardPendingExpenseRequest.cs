using CobraBotPro.Application.Common;
using MediatR;

namespace CobraBotPro.Application.PendingExpenseServices.DiscardPendingExpense.RequestAndHandler;

public class DiscardPendingExpenseRequest : IRequest<CommandResponse<Unit>>
{
    public int PendingExpenseId { get; init; }
}
