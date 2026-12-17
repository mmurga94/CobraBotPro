using CobraBotPro.Application.BudgetServices.Common;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.Enums;

namespace CobraBotPro.Application.Tests.BudgetServices;

/// <summary>
/// Hoy es miércoles 2 de diciembre de 2026: la semana va del lunes 30 de noviembre al domingo 6 de diciembre, así
/// que cruza el cambio de mes.
/// </summary>
internal static class BudgetTestData
{
    public static readonly DateOnly Today = new(2026, 12, 2);

    public const int PersonalId = 10;
    public const int HomeId = 20;

    public static readonly ExpenseCategory FoodOut = Category(1, "Comida afuera", PersonalId);
    public static readonly ExpenseCategory GoingOut = Category(2, "Salidas", PersonalId);
    public static readonly ExpenseCategory Taxi = Category(3, "Taxis", PersonalId);
    public static readonly ExpenseCategory Rent = Category(4, "Alquiler", HomeId);
    public static readonly ExpenseCategory Gifts = Category(5, "Regalos", null);

    public static readonly ExpenseCategory[] Categories = [FoodOut, GoingOut, Taxi, Rent, Gifts];

    public static ExpenseCategory Category(int id, string name, int? superId)
    {
        var category = ExpenseCategory.Create(name, "#fff", "pricetag", superId);
        SetId(category, id);
        return category;
    }

    public static Budget ForCategory(int id, ExpenseCategory category, decimal amount, BudgetKind kind = BudgetKind.Variable, decimal? weekly = null)
    {
        var budget = Budget.CreateForCategory(category.Id, amount, kind, weekly);
        budget.Category = category;
        SetId(budget, id);
        return budget;
    }

    public static Budget ForSuper(int id, int superId, string name, decimal amount, BudgetKind kind = BudgetKind.Variable)
    {
        var budget = Budget.CreateForSuperCategory(superId, amount, kind);
        budget.SuperCategory = ExpenseSuperCategory.Create(name, "#fff", "pricetag");
        SetId(budget.SuperCategory, superId);
        SetId(budget, id);
        return budget;
    }

    public static Budget Pool(int id, string name, decimal amount, decimal? weekly = null, params ExpenseCategory[] categories)
    {
        var budget = Budget.CreatePool(name, "#a78bfa", "layers-outline", categories, amount, BudgetKind.Variable, weekly);
        SetId(budget, id);
        return budget;
    }

    public static BudgetExpense Spent(int day, int month, ExpenseCategory category, decimal? amount)
        => new(new DateOnly(2026, month, day), category.Id, amount);

    public static void SetId(object entity, int id) => entity.GetType().GetProperty("Id")!.SetValue(entity, id);
}
