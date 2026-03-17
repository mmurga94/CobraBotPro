using CobraBotPro.Domain.Common;
using CobraBotPro.Domain.Enums;

namespace CobraBotPro.Domain.Entities;

public class Expense : IHasUserId
{
    private Expense() { }

    public int Id { get; private set; }

    public Guid UserId { get; set; }

    public decimal Amount { get; private set; }

    public string Description { get; private set; } = string.Empty;

    public DateTime Date { get; private set; }

    public int? CategoryId { get; private set; }

    public ExpenseCategory? Category { get; set; }

    public Currency Currency { get; private set; } = Currency.PEN;

    public string? Detail { get; private set; }

    public decimal? ExchangeRate { get; private set; }

    public decimal? LocalCurrencyAmount { get; private set; }

    public ICollection<ExpenseTag> Tags { get; set; } = [];

    public static Expense Create(decimal amount, string description, DateTime date, int? categoryId = null, Currency currency = Currency.PEN, string? detail = null, decimal? exchangeRate = null, decimal? localCurrencyAmount = null)
        => new() { Amount = amount, Description = description, Date = date, CategoryId = categoryId, Currency = currency, Detail = detail, ExchangeRate = exchangeRate, LocalCurrencyAmount = localCurrencyAmount };

    public void Update(decimal amount, string description, DateTime date, int? categoryId, Currency currency, string? detail = null, decimal? exchangeRate = null, decimal? localCurrencyAmount = null)
    {
        Amount = amount;
        Description = description;
        Date = date;
        CategoryId = categoryId;
        Currency = currency;
        Detail = detail;
        ExchangeRate = exchangeRate;
        LocalCurrencyAmount = localCurrencyAmount;
    }
}
