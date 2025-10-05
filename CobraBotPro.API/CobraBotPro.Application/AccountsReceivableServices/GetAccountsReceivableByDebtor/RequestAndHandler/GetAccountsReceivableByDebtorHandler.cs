using CobraBotPro.Application.AccountsReceivableServices.GetAccountsReceivableByDebtor.Models;
using CobraBotPro.Application.AccountsReceivableServices.GetAccountsReceivableByUser.Models;
using CobraBotPro.Domain.AccountsReceivableManagement.Params;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.AccountsReceivableServices.GetAccountsReceivableByDebtor.RequestAndHandler;

public class GetAccountsReceivableByDebtorHandler(IAccountsReceivableRepository accountsReceivableRepository)
    : IRequestHandler<GetAccountsReceivableByDebtorRequest, IEnumerable<GetAccountsReceivableByDebtorResponse>>
{
    public async Task<IEnumerable<GetAccountsReceivableByDebtorResponse>> Handle(GetAccountsReceivableByDebtorRequest request, CancellationToken cancellationToken)
    {
        IEnumerable<AccountsReceivable> accountsReceivables = await accountsReceivableRepository.GetAccountsReceivableByDebtorIdAsync(
            new GetByDebtorIdParams { DebtorId = request.DebtorId, DueDate = request.DueDate, IsPaid = request.Paid });
        return accountsReceivables.Select(ar => ar.MapToDebtorResponseModel()).OrderBy(ar => ar.DueDate);
    }
}