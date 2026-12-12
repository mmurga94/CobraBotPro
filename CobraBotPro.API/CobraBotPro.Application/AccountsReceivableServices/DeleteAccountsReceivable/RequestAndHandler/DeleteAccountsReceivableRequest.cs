using CobraBotPro.Application.Common;
using MediatR;

namespace CobraBotPro.Application.AccountsReceivableServices.DeleteAccountsReceivable.RequestAndHandler;

public class DeleteAccountsReceivableRequest : IRequest<CommandResponse<Unit>>
{
    public int Id { get; init; }
}
