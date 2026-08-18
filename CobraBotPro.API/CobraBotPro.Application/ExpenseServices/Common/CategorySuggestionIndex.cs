using CobraBotPro.Domain.Entities;

namespace CobraBotPro.Application.ExpenseServices.Common;

/// <summary>
/// Sugiere categoría para un gasto nuevo mirando cómo el usuario categorizó antes gastos con la
/// misma descripción. Lo comparten la importación por foto y la ingesta desde correo.
/// </summary>
public sealed class CategorySuggestionIndex
{
    private readonly Dictionary<string, Expense> byDescription;

    private CategorySuggestionIndex(Dictionary<string, Expense> byDescription)
        => this.byDescription = byDescription;

    public static CategorySuggestionIndex Build(IEnumerable<Expense> previousExpenses)
        => new(previousExpenses
            .Where(e => e.CategoryId.HasValue)
            .GroupBy(e => Normalize(e.Description))
            .ToDictionary(g => g.Key, g => g.OrderByDescending(e => e.Date).First()));

    /// <summary>Gasto previo con la misma descripción y categoría asignada, o null.</summary>
    public Expense? Find(string description)
        => byDescription.GetValueOrDefault(Normalize(description));

    private static string Normalize(string description)
        => description.Trim().ToLower();
}
