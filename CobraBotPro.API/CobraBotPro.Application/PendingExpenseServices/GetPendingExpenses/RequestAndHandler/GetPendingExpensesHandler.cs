using CobraBotPro.Application.PendingExpenseServices.GetPendingExpenses.Models;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.PendingExpenseServices.GetPendingExpenses.RequestAndHandler;

public class GetPendingExpensesHandler(IPendingExpenseRepository pendingExpenseRepository)
    : IRequestHandler<GetPendingExpensesRequest, IEnumerable<GetPendingExpensesResponse>>
{
    public async Task<IEnumerable<GetPendingExpensesResponse>> Handle(GetPendingExpensesRequest request, CancellationToken cancellationToken)
    {
        var pending = await pendingExpenseRepository.GetPendingAsync();
        return pending.Select(p => p.ToResponse());
    }
}
