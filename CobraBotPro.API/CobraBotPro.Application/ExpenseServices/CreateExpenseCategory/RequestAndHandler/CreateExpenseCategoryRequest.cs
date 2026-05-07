using CobraBotPro.Application.Common;
using CobraBotPro.Application.ExpenseServices.CreateExpenseCategory.Models;
using MediatR;

namespace CobraBotPro.Application.ExpenseServices.CreateExpenseCategory.RequestAndHandler;

public class CreateExpenseCategoryRequest : IRequest<CommandResponse<CreateExpenseCategoryResponse>>
{
    public string Name { get; init; } = string.Empty;
    public string Color { get; init; } = "#6366f1";
    public string Icon { get; init; } = "pricetag";
}
