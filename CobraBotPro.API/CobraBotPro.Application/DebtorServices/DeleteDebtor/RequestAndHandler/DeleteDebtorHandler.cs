using CobraBotPro.Application.Common;
using CobraBotPro.Application.Enums;
using CobraBotPro.Domain.DebtorAggregate;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.DebtorServices.DeleteDebtor.RequestAndHandler;

internal class DeleteDebtorHandler(IDebtorRepository debtorRepository)
    : IRequestHandler<DeleteDebtorRequest, CommandResponse<Unit>>
{
    public async Task<CommandResponse<Unit>> Handle(DeleteDebtorRequest request, CancellationToken cancellationToken)
    {
        Debtor? debtor = await debtorRepository.GetDebtorByIdAync(request.DebtorId);

        if(debtor is null)
        {
            return CommandResponse.Failure<Unit>("Deudor no encontrado.", ErrorType.NotFound);
        }

        await debtorRepository.DeleteDebtor(request.DebtorId);

        return CommandResponse.Success(Unit.Value);
    }
}

