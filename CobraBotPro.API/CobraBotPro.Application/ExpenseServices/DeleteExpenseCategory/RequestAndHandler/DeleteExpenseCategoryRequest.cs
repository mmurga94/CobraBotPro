using CobraBotPro.Application.Common;
using MediatR;

namespace CobraBotPro.Application.ExpenseServices.DeleteExpenseCategory.RequestAndHandler;

public class DeleteExpenseCategoryRequest : IRequest<CommandResponse<Unit>>
{
    public int CategoryId { get; init; }
}
