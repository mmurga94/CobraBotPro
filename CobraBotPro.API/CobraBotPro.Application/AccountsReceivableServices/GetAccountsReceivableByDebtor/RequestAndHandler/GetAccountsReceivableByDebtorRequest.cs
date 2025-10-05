using CobraBotPro.Application.AccountsReceivableServices.GetAccountsReceivableByDebtor.Models;
using MediatR;

namespace CobraBotPro.Application.AccountsReceivableServices.GetAccountsReceivableByDebtor.RequestAndHandler;

public record GetAccountsReceivableByDebtorRequest : IRequest<IEnumerable<GetAccountsReceivableByDebtorResponse>>
{
    public required int DebtorId { get; init; }

    public DateOnly? DueDate { get; init; }

    public bool? Paid {  get; init; }
}