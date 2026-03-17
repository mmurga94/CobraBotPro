using CobraBotPro.Application.Common;
using MediatR;

namespace CobraBotPro.Application.ExpenseSuperCategoryServices.DeleteExpenseSuperCategory.RequestAndHandler;

public class DeleteExpenseSuperCategoryRequest : IRequest<CommandResponse<Unit>>
{
    public int SuperCategoryId { get; init; }
}
