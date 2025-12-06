using CobraBotPro.Application.Common;
using CobraBotPro.Application.Enums;
using CobraBotPro.Domain.AccountsReceivableAggregate.Enums;
using CobraBotPro.Domain.Common;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.AccountsReceivableServices.UpdateAccountsReceivable.RequestAndHandler;

internal class UpdateAccountsReceivableHandler(
    IAccountsReceivableRepository accountsReceivableRepository,
    IUnitOfWork unitOfWork)
    : IRequestHandler<UpdateAccountsReceivableRequest, CommandResponse<Unit>>
{
    public async Task<CommandResponse<Unit>> Handle(
        UpdateAccountsReceivableRequest request,
        CancellationToken cancellationToken)
    {
        AccountsReceivable? accountsReceivable = await accountsReceivableRepository
            .GetAccountsReceivableByIdAsync(request.Id);

        if (accountsReceivable is null)
        {
            return CommandResponse.Failure<Unit>(
                "Cuenta por cobrar no encontrada.",
                ErrorType.NotFound);
        }

        Result<bool, AccountReceivableError> result = accountsReceivable.Update(
            request.Description,
            request.Amount,
            request.DueDate);

        if (result.IsFailure)
        {
            return CommandResponse.Failure<Unit>(
                result.Error.GetMessage(),
                ErrorType.BadRequest);
        }

        await unitOfWork.SaveChangesAsync();

        return CommandResponse.Success(Unit.Value);
    }
}
