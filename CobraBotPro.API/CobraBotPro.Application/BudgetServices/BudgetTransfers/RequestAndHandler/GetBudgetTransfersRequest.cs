using CobraBotPro.Application.BudgetServices.BudgetTransfers.Models;
using MediatR;

namespace CobraBotPro.Application.BudgetServices.BudgetTransfers.RequestAndHandler;

public class GetBudgetTransfersRequest : IRequest<IEnumerable<BudgetTransferResponse>>
{
    /// <summary>Cualquier día del mes; sin valor, el de hoy.</summary>
    public DateOnly? Month { get; init; }
}
