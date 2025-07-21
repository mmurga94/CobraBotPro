using CobraBotPro.Application.AccountsReceivableServices.GetAccountsReceivableByUser.Models;
using CobraBotPro.Application.Services;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.AccountsReceivableServices.GetAccountsReceivableByUser.RequestAndHandler;

public class GetAccountsReceivableByUserHandler(IAccountsReceivableRepository accountsReceivableRepository, ICurrentUserService currentUserService)
    : IRequestHandler<GetAccountsReceivableByUserRequest, IEnumerable<GetAccountsReceivableByUserResponse>>
{
    public async Task<IEnumerable<GetAccountsReceivableByUserResponse>> Handle(GetAccountsReceivableByUserRequest request, CancellationToken cancellationToken)
    {
        var userId = currentUserService.GetCurrentUserId();
        IEnumerable<AccountsReceivable> accountsReceivables = await accountsReceivableRepository.GetAccountsReceivableByUserIdAsync(userId);
        return accountsReceivables.Select(ar => ar.MapToResponseModel());
    }
}