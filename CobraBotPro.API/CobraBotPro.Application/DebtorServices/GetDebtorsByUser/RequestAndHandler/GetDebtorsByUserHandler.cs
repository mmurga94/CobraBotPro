using CobraBotPro.Application.DebtorServices.GetDebtorsByUser.Models;
using CobraBotPro.Application.Services;
using CobraBotPro.Domain.DebtorAggregate;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.DebtorServices.GetDebtorsByUser.RequestAndHandler;

public class GetDebtorsByUserHandler(IDebtorRepository debtorRepository, ICurrentUserService currentUserService)
    : IRequestHandler<GetDebtorsByUserRequest, IEnumerable<GetDebtorsByUserResponse>>
{
    public async Task<IEnumerable<GetDebtorsByUserResponse>> Handle(GetDebtorsByUserRequest request, CancellationToken cancellationToken)
    {
        var userId = currentUserService.GetCurrentUserId();
        IEnumerable<Debtor> debtors = await debtorRepository.GetDebtorsByUserIdAsync(userId);
        return debtors.Select(debtor => debtor.MapToResponseModel());
    }
}