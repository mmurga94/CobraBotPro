using CobraBotPro.Application.AccountsReceivableServices.GetAccountsReceivableByUser.Models;
using MediatR;

namespace CobraBotPro.Application.AccountsReceivableServices.GetAccountsReceivableByUser.RequestAndHandler;

public record GetAccountsReceivableByUserRequest : IRequest<IEnumerable<GetAccountsReceivableByUserResponse>>
{
    public required int UserId { get; init; }
}