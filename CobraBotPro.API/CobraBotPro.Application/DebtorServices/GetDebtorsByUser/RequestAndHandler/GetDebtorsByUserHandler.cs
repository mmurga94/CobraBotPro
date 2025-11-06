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
        IEnumerable<Debtor> debtors = await debtorRepository.GetDebtorsAsync(request.DueDate);

        if (request.DueDate.HasValue)
        {
            // Calculate filtered total debt (only unpaid accounts due on or before the date)
            return debtors.Select(debtor =>
            {
                decimal filteredTotal = debtor.AccountsReceivables
                    .Where(ar => ar.DueDate <= request.DueDate && !ar.Paid)
                    .Sum(ar => ar.GetBalance());

                return debtor.MapToResponseModel(filteredTotal);
            });
        }

        return debtors.Select(debtor => debtor.MapToResponseModel());
    }
}