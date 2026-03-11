using CobraBotPro.Domain.Common;

namespace CobraBotPro.Domain.Entities;

public class ExpenseTag : IHasUserId
{
    private ExpenseTag() { }

    public int Id { get; private set; }

    public Guid UserId { get; set; }

    public string Name { get; private set; } = string.Empty;

    public string Color { get; private set; } = "#f59e0b";

    public static ExpenseTag Create(string name, string color) => new() { Name = name, Color = color };

    public ICollection<Expense> Expenses { get; set; } = [];

    public void Update(string name, string color) { Name = name; Color = color; }
}
