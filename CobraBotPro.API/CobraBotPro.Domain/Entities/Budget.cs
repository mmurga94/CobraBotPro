using CobraBotPro.Domain.Common;
using CobraBotPro.Domain.Enums;

namespace CobraBotPro.Domain.Entities;

/// <summary>
/// Presupuesto mensual de una categoría, de una super categoría o de un fondo compartido: una sola bolsa para
/// varias categorías ("Comida afuera + Salidas"), con nombre propio y sin categoría ni super categoría.
/// </summary>
public class Budget : IHasUserId
{
    private Budget() { }

    public int Id { get; private set; }

    public Guid UserId { get; set; }

    public int? CategoryId { get; private set; }

    public ExpenseCategory? Category { get; set; }

    public int? SuperCategoryId { get; private set; }

    public ExpenseSuperCategory? SuperCategory { get; set; }

    /// <summary>Monto de cada mes. Los movimientos entre partidas (<see cref="BudgetTransfer"/>) lo cambian solo en su mes.</summary>
    public decimal Amount { get; private set; }

    public BudgetKind Kind { get; private set; } = BudgetKind.Variable;

    /// <summary>Tope por semana (lunes a domingo), además del mensual. Solo en los variables; null sin tope semanal.</summary>
    public decimal? WeeklyAmount { get; private set; }

    /// <summary>Nombre del fondo compartido; null en los de una categoría o super categoría.</summary>
    public string? Name { get; private set; }

    public string? Color { get; private set; }

    public string? Icon { get; private set; }

    /// <summary>Las categorías del fondo compartido; vacío en los de una categoría o super categoría.</summary>
    public ICollection<ExpenseCategory> PoolCategories { get; set; } = [];

    public bool IsPool => CategoryId is null && SuperCategoryId is null;

    public static Budget CreateForCategory(int categoryId, decimal amount, BudgetKind kind = BudgetKind.Variable, decimal? weeklyAmount = null)
        => WithSettings(new Budget { CategoryId = categoryId, Amount = amount }, kind, weeklyAmount);

    public static Budget CreateForSuperCategory(int superCategoryId, decimal amount, BudgetKind kind = BudgetKind.Variable, decimal? weeklyAmount = null)
        => WithSettings(new Budget { SuperCategoryId = superCategoryId, Amount = amount }, kind, weeklyAmount);

    public static Budget CreatePool(string name, string color, string icon, IEnumerable<ExpenseCategory> categories, decimal amount, BudgetKind kind = BudgetKind.Variable, decimal? weeklyAmount = null)
    {
        var budget = WithSettings(new Budget { Amount = amount }, kind, weeklyAmount);
        budget.UpdatePool(name, color, icon, categories);
        return budget;
    }

    public void Update(decimal amount) { Amount = amount; }

    /// <summary>Un fijo no tiene tope semanal: se paga una vez y entero.</summary>
    public void SetKind(BudgetKind kind, decimal? weeklyAmount)
    {
        Kind = kind;
        WeeklyAmount = kind == BudgetKind.Fixed ? null : weeklyAmount;
    }

    public void UpdatePool(string name, string color, string icon, IEnumerable<ExpenseCategory> categories)
    {
        Name = name;
        Color = color;
        Icon = icon;
        PoolCategories.Clear();
        foreach (var category in categories) PoolCategories.Add(category);
    }

    private static Budget WithSettings(Budget budget, BudgetKind kind, decimal? weeklyAmount)
    {
        budget.SetKind(kind, weeklyAmount);
        return budget;
    }
}
