using CobraBotPro.Application.Common;
using CobraBotPro.Application.Enums;
using CobraBotPro.Domain.Common;
using CobraBotPro.Domain.DebtorAggregate;
using CobraBotPro.Domain.DebtorAggregate.Enums;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.DebtorServices.UpdateDebtor.RequestAndHandler;

internal class UpdateDebtorHandler(IDebtorRepository debtorRepository, IUnitOfWork unitOfWork)
    : IRequestHandler<UpdateDebtorRequest, CommandResponse<Unit>>
{
    public async Task<CommandResponse<Unit>> Handle(UpdateDebtorRequest request, CancellationToken cancellationToken)
    {
        Debtor? debtor = await debtorRepository.GetDebtorByIdAync(request.Id);

        if(debtor is null)
        {
            return CommandResponse.Failure<Unit>("Deudor no encontrado.", ErrorType.NotFound);
        }

        Result<bool, DebtorError> result = debtor.Update(request.Name, request.Phone);

        if(result.IsFailure)
        {
            return CommandResponse.Failure<Unit>(result.Error.GetMessage(), ErrorType.BadRequest);
        }

        await unitOfWork.SaveChangesAsync();

        return CommandResponse.Success(Unit.Value);
    }
}
