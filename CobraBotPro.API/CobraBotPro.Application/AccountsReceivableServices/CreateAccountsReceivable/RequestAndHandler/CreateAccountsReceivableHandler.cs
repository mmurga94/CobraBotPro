using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.AccountsReceivableServices.CreateAccountsReceivable.RequestAndHandler;

public class CreateAccountsReceivableHandler(IAccountsReceivableRepository accountsReceivableRepository, IUnitOfWork unitOfWork)
    : IRequestHandler<CreateAccountsReceivableRequest, Unit>
{
    public async Task<Unit> Handle(CreateAccountsReceivableRequest request, CancellationToken cancellationToken)
    {
        AccountsReceivable accountsReceivable = new(
            userId: request.UserId,
            debtorId: request.DebtorId,
            description: request.Description,
            amount: request.Amount,
            dueDate: request.DueDate
            );

        await accountsReceivableRepository.CreateAccountsReceivableAsync(accountsReceivable);
        await unitOfWork.SaveChangesAsync();

        return Unit.Value;
    }
}