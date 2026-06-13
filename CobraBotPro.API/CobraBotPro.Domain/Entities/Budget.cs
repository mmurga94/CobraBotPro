using CobraBotPro.Domain.Common;

namespace CobraBotPro.Domain.Entities;

public class Budget : IHasUserId
{
    private Budget() { }

    public int Id { get; private set; }

    public Guid UserId { get; set; }

    public int CategoryId { get; private set; }

    public ExpenseCategory? Category { get; set; }

    public decimal Amount { get; private set; }

    public static Budget Create(int categoryId, decimal amount) => new() { CategoryId = categoryId, Amount = amount };

    public void Update(decimal amount) { Amount = amount; }
}
