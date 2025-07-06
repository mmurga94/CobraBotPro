using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.DebtorServices.CreateDebtor.RequestAndHandler;

public class CreateDebtorHandler(IDebtorRepository debtorRepository, IUnitOfWork unitOfWork)
    : IRequestHandler<CreateDebtorRequest, Unit>
{
    public async Task<Unit> Handle(CreateDebtorRequest request, CancellationToken cancellationToken)
    {
        Debtor debtor = new(
            firstName: request.FirstName,
            lastName: request.LastName,
            userId: request.UserId
            );

        await debtorRepository.CreateDebtorAsync(debtor);
        await unitOfWork.SaveChangesAsync();

        return Unit.Value;
    }
}