using CobraBotPro.Application.Common;
using CobraBotPro.Application.DebtorServices.CreateDebtor.Models;
using MediatR;

namespace CobraBotPro.Application.DebtorServices.CreateDebtor.RequestAndHandler;

public record CreateDebtorRequest : IRequest<CommandResponse<CreateDebtorResponse>>
{
    public required string FirstName { get; init; }
    public required string LastName { get; init; }
    public required int UserId { get; init; }
}