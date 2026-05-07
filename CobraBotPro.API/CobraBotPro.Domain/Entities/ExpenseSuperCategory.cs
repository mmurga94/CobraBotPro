using CobraBotPro.Domain.Common;

namespace CobraBotPro.Domain.Entities;

public class ExpenseSuperCategory : IHasUserId
{
    private ExpenseSuperCategory() { }

    public int Id { get; private set; }

    public Guid UserId { get; set; }

    public string Name { get; private set; } = string.Empty;

    public string Color { get; private set; } = "#6366f1";

    public string Icon { get; private set; } = "pricetag";

    public ICollection<ExpenseCategory> Categories { get; set; } = [];

    public static ExpenseSuperCategory Create(string name, string color, string icon) => new() { Name = name, Color = color, Icon = icon };

    public void Update(string name, string color, string icon) { Name = name; Color = color; Icon = icon; }
}
