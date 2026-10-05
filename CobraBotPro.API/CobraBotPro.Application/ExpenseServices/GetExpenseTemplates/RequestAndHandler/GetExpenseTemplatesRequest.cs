using CobraBotPro.Application.ExpenseServices.GetExpenseTemplates.Models;
using MediatR;

namespace CobraBotPro.Application.ExpenseServices.GetExpenseTemplates.RequestAndHandler;

public class GetExpenseTemplatesRequest : IRequest<IEnumerable<GetExpenseTemplatesResponse>>
{
}
