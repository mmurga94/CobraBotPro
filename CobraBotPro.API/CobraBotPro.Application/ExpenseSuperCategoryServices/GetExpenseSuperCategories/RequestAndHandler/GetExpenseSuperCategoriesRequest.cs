using CobraBotPro.Application.ExpenseSuperCategoryServices.GetExpenseSuperCategories.Models;
using MediatR;

namespace CobraBotPro.Application.ExpenseSuperCategoryServices.GetExpenseSuperCategories.RequestAndHandler;

public class GetExpenseSuperCategoriesRequest : IRequest<IEnumerable<GetExpenseSuperCategoriesResponse>>
{
}
