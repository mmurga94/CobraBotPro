using CobraBotPro.Application.Common;
using MediatR;

namespace CobraBotPro.Application.ExpenseServices.UpdateExpense.RequestAndHandler;

public class UpdateExpenseRequest : IRequest<CommandResponse<Unit>>
{
    public int ExpenseId { get; init; }
    public decimal Amount { get; init; }
    public string Description { get; init; } = string.Empty;
    public DateTime Date { get; init; }
    public int? CategoryId { get; init; }
    public int? PaymentMethodId { get; init; }
    public string Currency { get; init; } = "PEN";
    public string? Detail { get; init; }
    public IEnumerable<int> TagIds { get; init; } = [];
}
