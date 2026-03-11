using CobraBotPro.Application.Common;
using CobraBotPro.Application.ExpenseServices.CreateExpenseTag.Models;
using MediatR;

namespace CobraBotPro.Application.ExpenseServices.CreateExpenseTag.RequestAndHandler;

public class CreateExpenseTagRequest : IRequest<CommandResponse<CreateExpenseTagResponse>>
{
    public string Name { get; init; } = string.Empty;
    public string Color { get; init; } = "#f59e0b";
}
