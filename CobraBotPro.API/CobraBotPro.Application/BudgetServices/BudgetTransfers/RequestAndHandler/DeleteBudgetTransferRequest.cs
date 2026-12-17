using CobraBotPro.Application.Common;
using MediatR;

namespace CobraBotPro.Application.BudgetServices.BudgetTransfers.RequestAndHandler;

/// <summary>Deshace un movimiento: cada presupuesto vuelve a su monto de ese mes.</summary>
public class DeleteBudgetTransferRequest : IRequest<CommandResponse<Unit>>
{
    public int Id { get; init; }
}
