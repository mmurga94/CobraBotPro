using CobraBotPro.Application.Common;
using MediatR;

namespace CobraBotPro.Application.ExpenseServices.UpdateExpenseCategory.RequestAndHandler;

public class UpdateExpenseCategoryRequest : IRequest<CommandResponse<Unit>>
{
    public int Id { get; init; }
    public string Name { get; init; } = string.Empty;
    public string Color { get; init; } = string.Empty;
    public string Icon { get; init; } = "pricetag";
    public int? SuperCategoryId { get; init; }
}
