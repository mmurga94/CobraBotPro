using CobraBotPro.Application.Common;
using CobraBotPro.Domain.Enums;
using MediatR;

namespace CobraBotPro.Application.BudgetServices.UpdateBudget.RequestAndHandler;

/// <summary>
/// Las versiones de la app que solo mandan el monto no tocan lo demás: el tipo y el tope semanal cambian solo si
/// viene <see cref="Kind"/>, y las categorías y el nombre de un fondo solo si vienen.
/// </summary>
public class UpdateBudgetRequest : IRequest<CommandResponse<Unit>>
{
    public int Id { get; init; }
    public decimal Amount { get; init; }

    /// <summary>Con <see cref="Kind"/>, <see cref="WeeklyAmount"/> null quita el tope semanal.</summary>
    public BudgetKind? Kind { get; init; }
    public decimal? WeeklyAmount { get; init; }

    public IReadOnlyCollection<int>? CategoryIds { get; init; }
    public string? Name { get; init; }
    public string? Color { get; init; }
    public string? Icon { get; init; }
}
