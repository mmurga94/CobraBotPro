using CobraBotPro.Application.Common;
using MediatR;

namespace CobraBotPro.Application.AccountsReceivableServices.MoveAccountsReceivable.RequestAndHandler;

/// <summary>Pasa una deuda sin pagos a otro deudor del mismo usuario.</summary>
public class MoveAccountsReceivableRequest : IRequest<CommandResponse<Unit>>
{
    public int Id { get; init; }
    public int DebtorId { get; init; }
}
