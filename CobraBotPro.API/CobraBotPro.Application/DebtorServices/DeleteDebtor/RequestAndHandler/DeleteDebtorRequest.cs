using CobraBotPro.Application.Common;
using MediatR;

namespace CobraBotPro.Application.DebtorServices.DeleteDebtor.RequestAndHandler;

public class DeleteDebtorRequest : IRequest<CommandResponse<Unit>>
{
    public int DebtorId { get; init; }
}

