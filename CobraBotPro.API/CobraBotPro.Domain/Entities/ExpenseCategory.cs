using CobraBotPro.Domain.Common;

namespace CobraBotPro.Domain.Entities;

public class ExpenseCategory : IHasUserId
{
    private ExpenseCategory() { }

    public int Id { get; private set; }

    public Guid UserId { get; set; }

    public string Name { get; private set; } = string.Empty;

    public string Color { get; private set; } = "#6366f1";

    public string Icon { get; private set; } = "pricetag";

    public int? SuperCategoryId { get; private set; }

    public ExpenseSuperCategory? SuperCategory { get; set; }

    public ICollection<Expense> Expenses { get; set; } = [];

    public static ExpenseCategory Create(string name, string color, string icon, int? superCategoryId = null) => new() { Name = name, Color = color, Icon = icon, SuperCategoryId = superCategoryId };

    public void Update(string name, string color, string icon, int? superCategoryId) { Name = name; Color = color; Icon = icon; SuperCategoryId = superCategoryId; }
}
