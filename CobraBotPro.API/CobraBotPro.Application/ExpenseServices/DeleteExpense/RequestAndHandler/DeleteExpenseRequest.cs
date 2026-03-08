using CobraBotPro.Application.Common;
using MediatR;

namespace CobraBotPro.Application.ExpenseServices.DeleteExpense.RequestAndHandler;

public class DeleteExpenseRequest : IRequest<CommandResponse<Unit>>
{
    public int ExpenseId { get; init; }
}
