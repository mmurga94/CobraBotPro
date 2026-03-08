using CobraBotPro.Application.ExpenseServices.GetExpenses.Models;
using MediatR;

namespace CobraBotPro.Application.ExpenseServices.GetExpenses.RequestAndHandler;

public class GetExpensesRequest : IRequest<IEnumerable<GetExpensesResponse>>
{
    public DateTime? StartDate { get; init; }
    public DateTime? EndDate { get; init; }
}
