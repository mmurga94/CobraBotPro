using CobraBotPro.Application.Common;
using CobraBotPro.Application.PendingExpenseServices.GetPendingExpenseEmail.Models;
using MediatR;

namespace CobraBotPro.Application.PendingExpenseServices.GetPendingExpenseEmail.RequestAndHandler;

public class GetPendingExpenseEmailRequest : IRequest<CommandResponse<GetPendingExpenseEmailResponse>>
{
    public int PendingExpenseId { get; init; }
}
