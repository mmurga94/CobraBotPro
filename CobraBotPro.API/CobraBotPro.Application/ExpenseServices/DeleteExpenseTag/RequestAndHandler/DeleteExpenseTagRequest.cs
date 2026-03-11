using CobraBotPro.Application.Common;
using MediatR;

namespace CobraBotPro.Application.ExpenseServices.DeleteExpenseTag.RequestAndHandler;

public class DeleteExpenseTagRequest : IRequest<CommandResponse<Unit>>
{
    public int TagId { get; init; }
}
