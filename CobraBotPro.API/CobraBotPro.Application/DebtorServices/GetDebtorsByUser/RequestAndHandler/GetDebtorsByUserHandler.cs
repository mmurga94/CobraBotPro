using CobraBotPro.Application.DebtorServices.GetDebtorsByUser.Models;
using CobraBotPro.Domain.DebtorAggregate;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.DebtorServices.GetDebtorsByUser.RequestAndHandler;

public class GetDebtorsByUserHandler(IDebtorRepository debtorRepository)
    : IRequestHandler<GetDebtorsByUserRequest, IEnumerable<GetDebtorsByUserResponse>>
{
    public async Task<IEnumerable<GetDebtorsByUserResponse>> Handle(GetDebtorsByUserRequest request, CancellationToken cancellationToken)
    {
        IEnumerable<Debtor> debtors = await debtorRepository.GetDebtorsByUserIdAsync(request.UserId);
        return debtors.Select(debtor => debtor.MapToResponseModel());
    }
}