using CobraBotPro.Application.ExpenseServices.GetExpenses.Models;
using MediatR;

namespace CobraBotPro.Application.ExpenseServices.GetExpenses.RequestAndHandler;

public class GetExpensesRequest : IRequest<IEnumerable<GetExpensesResponse>>;
