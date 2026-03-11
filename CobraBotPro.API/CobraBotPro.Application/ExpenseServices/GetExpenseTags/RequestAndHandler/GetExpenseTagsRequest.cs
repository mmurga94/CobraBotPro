using CobraBotPro.Application.ExpenseServices.GetExpenseTags.Models;
using MediatR;

namespace CobraBotPro.Application.ExpenseServices.GetExpenseTags.RequestAndHandler;

public class GetExpenseTagsRequest : IRequest<IEnumerable<GetExpenseTagsResponse>>
{
}
