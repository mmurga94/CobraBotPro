using CobraBotPro.Application.Common;
using MediatR;

namespace CobraBotPro.Application.PendingExpenseServices.ConfirmPendingExpense.RequestAndHandler;

public class ConfirmPendingExpenseRequest : IRequest<CommandResponse<Unit>>
{
    public int PendingExpenseId { get; init; }
    public int? CategoryId { get; init; }
    public IEnumerable<int> TagIds { get; init; } = [];

    /// <summary>Ediciones opcionales del usuario sobre lo que extrajo el parser.</summary>
    public decimal? Amount { get; init; }
    public string? Description { get; init; }
    public DateTime? Date { get; init; }
    public string? Detail { get; init; }
}
