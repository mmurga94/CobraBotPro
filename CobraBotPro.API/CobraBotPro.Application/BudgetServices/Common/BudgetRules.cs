using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.Enums;

namespace CobraBotPro.Application.BudgetServices.Common;

/// <summary>Reglas que comparten crear y editar un presupuesto.</summary>
public static class BudgetRules
{
    public const int MaxPoolNameLength = 60;

    public static string? ValidateWeeklyAmount(decimal? weeklyAmount)
        => weeklyAmount is <= 0 ? "El tope semanal debe ser mayor a 0." : null;

    /// <summary>
    /// Una categoría cuenta en un solo presupuesto propio: el suyo o un fondo compartido. Las de un fondo son todas
    /// de la misma super categoría (o todas sin super categoría), así el fondo vive dentro de ese grupo.
    /// </summary>
    /// <param name="editing">El fondo que se edita: sus propias categorías no cuentan como "ya en otro fondo".</param>
    public static string? ValidatePoolCategories(
        IReadOnlyCollection<int> categoryIds,
        IReadOnlyCollection<ExpenseCategory> userCategories,
        IEnumerable<Budget> budgets,
        Budget? editing = null)
    {
        if (categoryIds.Count == 0) return "Elige al menos una categoría para el fondo.";

        var byId = userCategories.ToDictionary(c => c.Id);
        if (categoryIds.Any(id => !byId.ContainsKey(id))) return "Alguna de las categorías no existe.";

        var selected = categoryIds.Distinct().Select(id => byId[id]).ToList();
        if (selected.Select(c => c.SuperCategoryId).Distinct().Count() > 1)
            return "Las categorías de un fondo tienen que ser de la misma super categoría.";

        foreach (var budget in budgets)
        {
            if (editing is not null && budget.Id == editing.Id) continue;

            if (budget.CategoryId is { } budgeted && categoryIds.Contains(budgeted))
                return $"{byId[budgeted].Name} ya tiene su propio presupuesto.";

            var shared = budget.PoolCategories.FirstOrDefault(c => categoryIds.Contains(c.Id));
            if (shared is not null)
                return $"{shared.Name} ya está en el fondo {budget.Name}.";
        }

        return null;
    }

    /// <summary>
    /// Una super categoría es fija solo si todo lo que tiene adentro con presupuesto (sus categorías y fondos) es fijo:
    /// si alguno es variable, ella también pasa a variable. Se aplica al grupo de <paramref name="changed"/>, el
    /// presupuesto que se acaba de crear o cambiar (puede ser el de la super misma).
    /// </summary>
    /// <returns>El presupuesto de la super si pasó a variable; null si no cambió.</returns>
    public static Budget? MakeSuperVariableIfAnyInsideIs(
        Budget changed,
        IEnumerable<Budget> budgets,
        IReadOnlyCollection<ExpenseCategory> userCategories)
    {
        var all = budgets.Append(changed).Distinct().ToList();
        var superOf = userCategories.ToDictionary(c => c.Id, c => c.SuperCategoryId);

        int? SuperOf(Budget budget) =>
            budget.SuperCategoryId
            ?? (budget.CategoryId is { } categoryId ? superOf.GetValueOrDefault(categoryId) : null)
            ?? budget.PoolCategories.FirstOrDefault()?.SuperCategoryId;

        if (SuperOf(changed) is not { } superId) return null;

        var superBudget = all.FirstOrDefault(b => b.SuperCategoryId == superId);
        if (superBudget is not { Kind: BudgetKind.Fixed }) return null;

        var anyVariableInside = all.Any(b => b != superBudget && b.Kind == BudgetKind.Variable && SuperOf(b) == superId);
        if (!anyVariableInside) return null;

        superBudget.SetKind(BudgetKind.Variable, null);
        return superBudget;
    }

    /// <summary>Una categoría de un fondo compartido no puede tener además su propio presupuesto.</summary>
    public static string? ValidateCategoryNotInPool(int categoryId, IEnumerable<Budget> budgets)
        => budgets.FirstOrDefault(b => b.PoolCategories.Any(c => c.Id == categoryId)) is { } pool
            ? $"Esa categoría ya está en el fondo {pool.Name}."
            : null;
}
