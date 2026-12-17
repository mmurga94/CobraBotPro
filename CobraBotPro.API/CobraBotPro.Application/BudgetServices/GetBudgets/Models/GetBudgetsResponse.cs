using CobraBotPro.Domain.Enums;

namespace CobraBotPro.Application.BudgetServices.GetBudgets.Models;

/// <summary>
/// Los campos de antes no cambian de significado (<see cref="Amount"/> es el monto de cada mes) para que las
/// versiones de la app que no conocen los nuevos sigan mostrando lo mismo. Un fondo compartido llega sin
/// categoría ni super categoría: esas versiones lo saltean.
/// </summary>
public class GetBudgetsResponse
{
    public int Id { get; init; }
    public int? CategoryId { get; init; }
    public int? SuperCategoryId { get; init; }
    public decimal Amount { get; init; }
    public string? CategoryName { get; init; }
    public string? CategoryColor { get; init; }
    public string? CategoryIcon { get; init; }
    public string? SuperCategoryName { get; init; }
    public string? SuperCategoryColor { get; init; }
    public string? SuperCategoryIcon { get; init; }

    public BudgetKind Kind { get; init; }
    public decimal? WeeklyAmount { get; init; }

    /// <summary>Fondo compartido: una bolsa para varias categorías, con nombre propio.</summary>
    public bool IsPool { get; init; }
    public string? Name { get; init; }
    public string? Color { get; init; }
    public string? Icon { get; init; }
    /// <summary>Las categorías del fondo compartido; vacío en los demás.</summary>
    public IReadOnlyList<int> CategoryIds { get; init; } = [];

    /// <summary>Lo que se le movió en el mes pedido: lo que recibió de otras partidas menos lo que les pasó.</summary>
    public decimal Transferred { get; init; }
    /// <summary>El monto de ese mes: <see cref="Amount"/> más <see cref="Transferred"/>.</summary>
    public decimal MonthAmount { get; init; }
}
