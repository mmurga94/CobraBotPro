using CobraBotPro.Domain.Enums;

namespace CobraBotPro.API.BudgetController.Dtos;

/// <summary>Lo que no viene no cambia (las versiones de la app que solo mandan el monto).</summary>
public class UpdateBudgetDto
{
    public int Id { get; init; }
    public decimal Amount { get; init; }

    /// <summary>Con <see cref="Kind"/>, <see cref="WeeklyAmount"/> null quita el tope semanal.</summary>
    public BudgetKind? Kind { get; init; }
    public decimal? WeeklyAmount { get; init; }

    public List<int>? CategoryIds { get; init; }
    public string? Name { get; init; }
    public string? Color { get; init; }
    public string? Icon { get; init; }
}
