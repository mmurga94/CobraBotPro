using CobraBotPro.Application.Common;
using CobraBotPro.Application.DebtorServices.CreateDebtor.Models;
using MediatR;

namespace CobraBotPro.Application.DebtorServices.CreateDebtor.RequestAndHandler;

public record CreateDebtorRequest : IRequest<CommandResponse<CreateDebtorResponse>>
{
    public required string Name { get; init; }
    public string? Phone { get; init; }
}