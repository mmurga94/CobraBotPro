using CobraBotPro.Application.Common;
using CobraBotPro.Application.ExpenseServices.CreateExpenseCategory.Models;
using MediatR;

namespace CobraBotPro.Application.ExpenseServices.CreateExpenseCategory.RequestAndHandler;

public class CreateExpenseCategoryRequest : IRequest<CommandResponse<CreateExpenseCategoryResponse>>
{
    public string Name { get; init; } = string.Empty;
    public int? SuperCategoryId { get; init; }
    public IReadOnlyList<string> AvailableIcons { get; init; } = [];
}
