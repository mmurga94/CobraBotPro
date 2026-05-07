using CobraBotPro.Application.Common;
using CobraBotPro.Application.ExpenseSuperCategoryServices.CreateExpenseSuperCategory.Models;
using MediatR;

namespace CobraBotPro.Application.ExpenseSuperCategoryServices.CreateExpenseSuperCategory.RequestAndHandler;

public class CreateExpenseSuperCategoryRequest : IRequest<CommandResponse<CreateExpenseSuperCategoryResponse>>
{
    public string Name { get; init; } = string.Empty;
    public IReadOnlyList<string> AvailableIcons { get; init; } = [];
}
