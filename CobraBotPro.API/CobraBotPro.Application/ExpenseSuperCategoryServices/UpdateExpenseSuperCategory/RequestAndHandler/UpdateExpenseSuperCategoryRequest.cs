using CobraBotPro.Application.Common;
using MediatR;

namespace CobraBotPro.Application.ExpenseSuperCategoryServices.UpdateExpenseSuperCategory.RequestAndHandler;

public class UpdateExpenseSuperCategoryRequest : IRequest<CommandResponse<Unit>>
{
    public int Id { get; init; }
    public string Name { get; init; } = string.Empty;
    public string Color { get; init; } = string.Empty;
    public string Icon { get; init; } = "pricetag";
}
