namespace CobraBotPro.Application.BudgetServices.GetBudgetAverages.Models;

/// <summary>
/// Lo que el usuario gasta en promedio por mes en cada categoría y super categoría, en los últimos meses
/// completos: para poner un presupuesto con su gasto real. El de un fondo compartido es la suma de sus categorías.
/// </summary>
public class GetBudgetAveragesResponse
{
    /// <summary>Cuántos meses completos entran en el promedio (hasta 3; menos si empezó a usar la app hace poco). 0 sin gastos.</summary>
    public int Months { get; init; }
    /// <summary>Primer día del primer mes del promedio.</summary>
    public DateOnly? From { get; init; }
    /// <summary>Último día del último mes del promedio.</summary>
    public DateOnly? To { get; init; }
    public IReadOnlyList<CategoryAverage> Categories { get; init; } = [];
    public IReadOnlyList<SuperCategoryAverage> SuperCategories { get; init; } = [];
}

public record CategoryAverage(int CategoryId, decimal Average);

public record SuperCategoryAverage(int SuperCategoryId, decimal Average);
