using CobraBotPro.Application.Common;
using MediatR;

namespace CobraBotPro.Application.ExpenseServices.DeleteExpenseTemplate.RequestAndHandler;

public class DeleteExpenseTemplateRequest : IRequest<CommandResponse<Unit>>
{
    public int TemplateId { get; init; }
}
