using CobraBotPro.Application.Common;
using MediatR;

namespace CobraBotPro.Application.ExpenseServices.UpdateExpenseTag.RequestAndHandler;

public class UpdateExpenseTagRequest : IRequest<CommandResponse<Unit>>
{
    public int Id { get; init; }
    public string Name { get; init; } = string.Empty;
    public string Color { get; init; } = string.Empty;
}
