using CobraBotPro.Application.AccountsReceivableServices.CreateAccountsReceivable.Model;
using CobraBotPro.Application.Common;
using CobraBotPro.Application.Services;
using CobraBotPro.Domain.DebtorAggregate;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.AccountsReceivableServices.CreateAccountsReceivable.RequestAndHandler;

public class CreateAccountsReceivableHandler(
    IAccountsReceivableRepository accountsReceivableRepository, 
    IUserRepository userRepository,
    IDebtorRepository debtorRepository,
    IUnitOfWork unitOfWork,
    ICurrentUserService currentUserService)
    : IRequestHandler<CreateAccountsReceivableRequest, CommandResponse<CreateAccountReceivableResponse>>
{
    public async Task<CommandResponse<CreateAccountReceivableResponse>> Handle(
        CreateAccountsReceivableRequest request, CancellationToken cancellationToken)
    {
        var userId = currentUserService.GetCurrentUserId();
        
        User? user = await userRepository.GetUserByIdAsync(userId);

        if(user is null)
        {
            return CommandResponse.Failure<CreateAccountReceivableResponse>("User doesn't exists");
        }

        Debtor? debtor = await debtorRepository.GetDebtorByIdAync(request.DebtorId);

        if(debtor is null)
        {
            return CommandResponse.Failure<CreateAccountReceivableResponse>("Debtor doesn't exists");
        }

        AccountsReceivable accountsReceivable = new(
            userId: userId,
            debtorId: request.DebtorId,
            description: request.Description,
            amount: request.Amount,
            dueDate: request.DueDate
            );

        AccountsReceivable response = await accountsReceivableRepository
            .CreateAccountsReceivableAsync(accountsReceivable);

        await unitOfWork.SaveChangesAsync();

        return CommandResponse.Success(
                new CreateAccountReceivableResponse { Id = response.Id }
            );
    }
}