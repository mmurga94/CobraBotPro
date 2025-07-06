using MediatR;

namespace CobraBotPro.Application.AccountsReceivableServices.CreateAccountsReceivable.RequestAndHandler;

public record CreateAccountsReceivableRequest : IRequest<Unit>
{
    public required int UserId { get; init; }
    public required int DebtorId { get; init; }
    public required string Description { get; init; }
    public required decimal Amount { get; init; }
    public DateTime? DueDate { get; init; }
}