using CobraBotPro.Application.AccountsReceivableServices.GetAccountsReceivableByUser.Models;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.AccountsReceivableServices.GetAccountsReceivableByUser.RequestAndHandler;

public class GetAccountsReceivableByUserHandler(IAccountsReceivableRepository accountsReceivableRepository)
    : IRequestHandler<GetAccountsReceivableByUserRequest, IEnumerable<GetAccountsReceivableByUserResponse>>
{
    public async Task<IEnumerable<GetAccountsReceivableByUserResponse>> Handle(GetAccountsReceivableByUserRequest request, CancellationToken cancellationToken)
    {
        IEnumerable<AccountsReceivable> accountsReceivables = await accountsReceivableRepository.GetAccountsReceivableByUserIdAsync(request.UserId);
        return accountsReceivables.Select(ar => ar.MapToResponseModel());
    }
}