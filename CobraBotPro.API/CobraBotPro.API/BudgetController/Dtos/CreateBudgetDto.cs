using CobraBotPro.Domain.Enums;

namespace CobraBotPro.API.BudgetController.Dtos;

public class CreateBudgetDto
{
    public int? CategoryId { get; init; }
    public int? SuperCategoryId { get; init; }
    public decimal Amount { get; init; }

    /// <summary>Fondo compartido: sus categorías y su nombre (sin <see cref="CategoryId"/> ni <see cref="SuperCategoryId"/>).</summary>
    public List<int>? CategoryIds { get; init; }
    public string? Name { get; init; }
    public string? Color { get; init; }
    public string? Icon { get; init; }

    /// <summary>"Variable" o "Fixed"; sin valor, variable.</summary>
    public BudgetKind? Kind { get; init; }
    public decimal? WeeklyAmount { get; init; }
}
