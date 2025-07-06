using MediatR;

namespace CobraBotPro.Application.DebtorServices.CreateDebtor.RequestAndHandler;

public record CreateDebtorRequest : IRequest<Unit>
{
    public required string FirstName { get; init; }
    public required string LastName { get; init; }
    public required int UserId { get; init; }
}