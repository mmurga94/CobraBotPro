using CobraBotPro.Application.DebtorServices.GetDebtorsByUser.Models;
using MediatR;

namespace CobraBotPro.Application.DebtorServices.GetDebtorsByUser.RequestAndHandler;

public record GetDebtorsByUserRequest(DateOnly? DueDate = null) : IRequest<IEnumerable<GetDebtorsByUserResponse>>
{
}