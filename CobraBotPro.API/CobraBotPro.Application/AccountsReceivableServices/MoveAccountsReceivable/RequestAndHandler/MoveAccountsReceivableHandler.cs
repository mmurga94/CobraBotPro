using CobraBotPro.Application.Common;
using CobraBotPro.Application.Enums;
using CobraBotPro.Domain.AccountsReceivableAggregate.Enums;
using CobraBotPro.Domain.Common;
using CobraBotPro.Domain.DebtorAggregate;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.AccountsReceivableServices.MoveAccountsReceivable.RequestAndHandler;

public class MoveAccountsReceivableHandler(
    IAccountsReceivableRepository accountsReceivableRepository,
    IDebtorRepository debtorRepository,
    IUnitOfWork unitOfWork)
    : IRequestHandler<MoveAccountsReceivableRequest, CommandResponse<Unit>>
{
    public async Task<CommandResponse<Unit>> Handle(
        MoveAccountsReceivableRequest request,
        CancellationToken cancellationToken)
    {
        AccountsReceivable? accountsReceivable = await accountsReceivableRepository
            .GetAccountsReceivableByIdAsync(request.Id);

        if (accountsReceivable is null)
        {
            return CommandResponse.Failure<Unit>("Cuenta por cobrar no encontrada.", ErrorType.NotFound);
        }

        // El filtro por usuario del DbContext hace que solo se encuentren sus propios deudores.
        Debtor? debtor = await debtorRepository.GetDebtorByIdAync(request.DebtorId);

        if (debtor is null)
        {
            return CommandResponse.Failure<Unit>("El deudor no existe", ErrorType.NotFound);
        }

        Result<bool, AccountReceivableError> result = accountsReceivable.MoveToDebtor(debtor);

        if (result.IsFailure)
        {
            return CommandResponse.Failure<Unit>(result.Error.GetMessage(), ErrorType.BadRequest);
        }

        await unitOfWork.SaveChangesAsync();

        return CommandResponse.Success(Unit.Value);
    }
}
