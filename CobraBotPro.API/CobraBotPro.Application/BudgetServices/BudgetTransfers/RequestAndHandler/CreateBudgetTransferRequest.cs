using CobraBotPro.Application.BudgetServices.BudgetTransfers.Models;
using CobraBotPro.Application.Common;
using MediatR;

namespace CobraBotPro.Application.BudgetServices.BudgetTransfers.RequestAndHandler;

public class CreateBudgetTransferRequest : IRequest<CommandResponse<CreateBudgetTransferResponse>>
{
    public int FromBudgetId { get; init; }
    public int ToBudgetId { get; init; }
    public decimal Amount { get; init; }
    /// <summary>Cualquier día del mes al que aplica; sin valor, el de hoy.</summary>
    public DateOnly? Month { get; init; }
}
