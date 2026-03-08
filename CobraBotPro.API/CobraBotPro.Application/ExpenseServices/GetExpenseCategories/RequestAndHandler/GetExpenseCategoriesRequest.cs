using CobraBotPro.Application.ExpenseServices.GetExpenseCategories.Models;
using MediatR;

namespace CobraBotPro.Application.ExpenseServices.GetExpenseCategories.RequestAndHandler;

public class GetExpenseCategoriesRequest : IRequest<IEnumerable<GetExpenseCategoriesResponse>>;
