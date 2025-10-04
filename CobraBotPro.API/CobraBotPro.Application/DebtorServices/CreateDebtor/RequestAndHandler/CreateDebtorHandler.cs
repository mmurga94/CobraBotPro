using CobraBotPro.Application.Common;
using CobraBotPro.Application.DebtorServices.CreateDebtor.Models;
using CobraBotPro.Application.Enums;
using CobraBotPro.Domain.Common;
using CobraBotPro.Domain.DebtorAggregate;
using CobraBotPro.Domain.DebtorAggregate.Enums;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.DebtorServices.CreateDebtor.RequestAndHandler;

public class CreateDebtorHandler(IDebtorRepository debtorRepository, IUnitOfWork unitOfWork)
    : IRequestHandler<CreateDebtorRequest, CommandResponse<CreateDebtorResponse>>
{
    public async Task<CommandResponse<CreateDebtorResponse>> 
        Handle(CreateDebtorRequest request, CancellationToken cancellationToken)
    {
        IEnumerable<Debtor> existingDebtors = await debtorRepository.GetDebtorsAsync();

        if (DebtorExists(existingDebtors, request.Name))
        {
            return CommandResponse.Failure<CreateDebtorResponse>(
                "A debtor with the same first and last name already exists for this user.", ErrorType.BadRequest);
        }

        Result<Debtor,DebtorError> debtorCreateResult = Debtor.Create(
            name: request.Name,
            phone: request.Phone
        );

        if (debtorCreateResult.IsFailure || debtorCreateResult.Entity is null)
        {
            return CommandResponse.Failure<CreateDebtorResponse>(debtorCreateResult.Error.GetMessage(), ErrorType.BadRequest);
        }

        Debtor createdDebtor = await debtorRepository.CreateDebtorAsync(debtorCreateResult.Entity);
        await unitOfWork.SaveChangesAsync();

        return CommandResponse.Success(
                new CreateDebtorResponse
                {
                    DebtorId = createdDebtor.Id,
                }
            );
    }

    private bool DebtorExists(
        IEnumerable<Debtor> existingDebtors, string name)
    {
        return existingDebtors.Any(d => d.Name == name);
    }
}