using CobraBotPro.Application.DebtorServices.GetDebtorsByUser.Models;
using MediatR;

namespace CobraBotPro.Application.DebtorServices.GetDebtorsByUser.RequestAndHandler;

public record GetDebtorsByUserRequest : IRequest<IEnumerable<GetDebtorsByUserResponse>>
{
    public required int UserId { get; init; }
}