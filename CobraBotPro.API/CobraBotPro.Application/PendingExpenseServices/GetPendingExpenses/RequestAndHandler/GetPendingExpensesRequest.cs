using CobraBotPro.Application.PendingExpenseServices.GetPendingExpenses.Models;
using MediatR;

namespace CobraBotPro.Application.PendingExpenseServices.GetPendingExpenses.RequestAndHandler;

public class GetPendingExpensesRequest : IRequest<IEnumerable<GetPendingExpensesResponse>>;
