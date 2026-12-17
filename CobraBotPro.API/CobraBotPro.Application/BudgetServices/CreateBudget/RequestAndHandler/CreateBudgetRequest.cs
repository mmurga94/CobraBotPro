using CobraBotPro.Application.BudgetServices.CreateBudget.Models;
using CobraBotPro.Application.Common;
using CobraBotPro.Domain.Enums;
using MediatR;

namespace CobraBotPro.Application.BudgetServices.CreateBudget.RequestAndHandler;

public class CreateBudgetRequest : IRequest<CommandResponse<CreateBudgetResponse>>
{
    public int? CategoryId { get; init; }
    public int? SuperCategoryId { get; init; }
    public decimal Amount { get; init; }

    /// <summary>Las categorías de un fondo compartido; con ellas no van <see cref="CategoryId"/> ni <see cref="SuperCategoryId"/>.</summary>
    public IReadOnlyCollection<int>? CategoryIds { get; init; }
    public string? Name { get; init; }
    public string? Color { get; init; }
    public string? Icon { get; init; }

    /// <summary>Sin valor (las versiones de la app que no lo conocen) queda variable.</summary>
    public BudgetKind? Kind { get; init; }
    public decimal? WeeklyAmount { get; init; }
}
