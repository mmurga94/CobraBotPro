namespace CobraBotPro.API.ExpenseController.Dtos;

public class BulkCreateExpensesDto
{
    public required IEnumerable<BulkExpenseItemDto> Expenses { get; init; }
}

public class BulkExpenseItemDto
{
    public required decimal Amount { get; init; }
    public required string Description { get; init; }
    public required DateTime Date { get; init; }
    public int? CategoryId { get; init; }
    public string Currency { get; init; } = "PEN";
    public string? Detail { get; init; }
    public IEnumerable<int>? TagIds { get; init; }
    public int? PaymentMethodId { get; init; }
}
