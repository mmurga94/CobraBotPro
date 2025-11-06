using CobraBotPro.Application.AccountsReceivableServices.GetAccountsReceivableByUser.Models;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using CobraBotPro.Domain.RepositoryInterfaces.Params;
using MediatR;

namespace CobraBotPro.Application.AccountsReceivableServices.GetAccountsReceivableByUser.RequestAndHandler;

public class GetAccountsReceivableByUserHandler(IAccountsReceivableRepository accountsReceivableRepository)
    : IRequestHandler<GetAccountsReceivableByUserRequest, IEnumerable<GetAccountsReceivableByUserResponse>>
{
    public async Task<IEnumerable<GetAccountsReceivableByUserResponse>> Handle(GetAccountsReceivableByUserRequest request, CancellationToken cancellationToken)
    {
        GetAccountsReceivableParams? filterParams = null;

        if (request.DueDate.HasValue || request.Paid.HasValue || (request.DebtorIds != null && request.DebtorIds.Any()))
        {
            filterParams = new GetAccountsReceivableParams
            {
                DueDate = request.DueDate,
                IsPaid = request.Paid,
                DebtorIds = request.DebtorIds
            };
        }

        IEnumerable<AccountsReceivable> accountsReceivables = await accountsReceivableRepository.GetAccountsReceivableAsync(filterParams);
        return accountsReceivables.Select(ar => ar.MapToResponseModel());
    }
}