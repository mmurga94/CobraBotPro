using CobraBotPro.Domain.Common;

namespace CobraBotPro.Domain.Entities;

public class Budget : IHasUserId
{
    private Budget() { }

    public int Id { get; private set; }

    public Guid UserId { get; set; }

    public int? CategoryId { get; private set; }

    public ExpenseCategory? Category { get; set; }

    public int? SuperCategoryId { get; private set; }

    public ExpenseSuperCategory? SuperCategory { get; set; }

    public decimal Amount { get; private set; }

    public static Budget CreateForCategory(int categoryId, decimal amount) => new() { CategoryId = categoryId, Amount = amount };

    public static Budget CreateForSuperCategory(int superCategoryId, decimal amount) => new() { SuperCategoryId = superCategoryId, Amount = amount };

    public void Update(decimal amount) { Amount = amount; }
}
