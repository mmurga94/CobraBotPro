using CobraBotPro.Application.AccountsReceivableServices.GetAccountsReceivableByUser.Models;
using MediatR;

namespace CobraBotPro.Application.AccountsReceivableServices.GetAccountsReceivableByUser.RequestAndHandler;

public record GetAccountsReceivableByUserRequest(
    DateOnly? DueDate = null,
    bool? Paid = null,
    List<int>? DebtorIds = null)
    : IRequest<IEnumerable<GetAccountsReceivableByUserResponse>>
{
}