using CobraBotPro.Application.Common;
using CobraBotPro.Application.ExpenseServices.CreateExpense.Models;
using MediatR;

namespace CobraBotPro.Application.ExpenseServices.CreateExpense.RequestAndHandler;

public class CreateExpenseRequest : IRequest<CommandResponse<CreateExpenseResponse>>
{
    public decimal Amount { get; init; }
    public string Description { get; init; } = string.Empty;
    public DateTime Date { get; init; }
    public int? CategoryId { get; init; }
    public int? PaymentMethodId { get; init; }
    public string Currency { get; init; } = "PEN";
    public string? Detail { get; init; }
    public IEnumerable<int> TagIds { get; init; } = [];
}
