using CobraBotPro.Domain.Enums;

namespace CobraBotPro.Application.ExpenseServices.GetExpenses.Models;

public class GetExpensesResponse
{
    public int Id { get; init; }
    public decimal Amount { get; init; }
    public string Description { get; init; } = string.Empty;
    public DateTime Date { get; init; }
    public int? CategoryId { get; init; }
    public string? CategoryName { get; init; }
    public string? CategoryColor { get; init; }
    public string? CategoryIcon { get; init; }
    public int? PaymentMethodId { get; init; }
    public string? PaymentMethodName { get; init; }
    public PaymentMethodType? PaymentMethodType { get; init; }
    public string Currency { get; init; } = "PEN";
    public string? Detail { get; init; }
    public decimal? ExchangeRate { get; init; }
    public decimal? LocalCurrencyAmount { get; init; }
    public IEnumerable<ExpenseTagItem> Tags { get; init; } = [];
}

public record ExpenseTagItem(int Id, string Name, string Color);
