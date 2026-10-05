using MediatR;

namespace CobraBotPro.Application.ExpenseServices.BulkCreateExpenses.RequestAndHandler;

public class BulkCreateExpensesRequest : IRequest<Unit>
{
    public IEnumerable<BulkExpenseItem> Expenses { get; init; } = [];
}

public record BulkExpenseItem(decimal Amount, string Description, DateTime Date, int? CategoryId, string Currency = "PEN", string? Detail = null, IEnumerable<int>? TagIds = null, int? PaymentMethodId = null);
