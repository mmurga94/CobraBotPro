using CobraBotPro.Application.Common;
using CobraBotPro.Application.DebtorServices.CreateDebtor.Models;
using CobraBotPro.Application.Services;
using CobraBotPro.Domain.Common;
using CobraBotPro.Domain.DebtorAggregate;
using CobraBotPro.Domain.DebtorAggregate.Enums;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.DebtorServices.CreateDebtor.RequestAndHandler;

public class CreateDebtorHandler(IDebtorRepository debtorRepository, IUnitOfWork unitOfWork, ICurrentUserService currentUserService)
    : IRequestHandler<CreateDebtorRequest, CommandResponse<CreateDebtorResponse>>
{
    public async Task<CommandResponse<CreateDebtorResponse>> 
        Handle(CreateDebtorRequest request, CancellationToken cancellationToken)
    {
        var userId = currentUserService.GetCurrentUserId();
        
        IEnumerable<Debtor> existingDebtors = await debtorRepository.GetDebtorsByUserIdAsync(userId);

        if (DebtorExists(existingDebtors, request.FirstName, request.LastName))
        {
            return CommandResponse.Failure<CreateDebtorResponse>(
                "A debtor with the same first and last name already exists for this user.");
        }

        Result<Debtor,DebtorError> debtorCreateResult = Debtor.Create(
            firstName: request.FirstName,
            lastName: request.LastName,
            userId: userId
            );

        if (debtorCreateResult.IsFailure)
        {
            return CommandResponse.Failure<CreateDebtorResponse>(debtorCreateResult.Error.GetMessage());
        }

        Debtor createdDebtor = await debtorRepository.CreateDebtorAsync(debtorCreateResult.Entity!);
        await unitOfWork.SaveChangesAsync();

        return CommandResponse.Success(
                new CreateDebtorResponse
                {
                    DebtorId = createdDebtor.Id,
                }
            );
    }

    private bool DebtorExists(
        IEnumerable<Debtor> existingDebtors, string firstName, string lastName)
    {
        return existingDebtors.Any(d => d.FirstName == firstName && d.LastName == lastName);
    }
}