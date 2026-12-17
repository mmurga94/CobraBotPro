using CobraBotPro.Application.BudgetServices.GetBudgets.Models;
using MediatR;

namespace CobraBotPro.Application.BudgetServices.GetBudgets.RequestAndHandler;

public class GetBudgetsRequest : IRequest<IEnumerable<GetBudgetsResponse>>
{
    /// <summary>Mes del que se suman los movimientos entre partidas (cualquier día de ese mes); sin valor, el de hoy.</summary>
    public DateOnly? Month { get; init; }
}
