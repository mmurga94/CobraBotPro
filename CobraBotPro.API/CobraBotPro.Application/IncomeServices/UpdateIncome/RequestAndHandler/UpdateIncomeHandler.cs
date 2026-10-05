using CobraBotPro.Application.Common;
using CobraBotPro.Application.Enums;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.IncomeServices.UpdateIncome.RequestAndHandler;

public class UpdateIncomeHandler(IIncomeRepository incomeRepository, IUnitOfWork unitOfWork)
    : IRequestHandler<UpdateIncomeRequest, CommandResponse<Unit>>
{
    public async Task<CommandResponse<Unit>> Handle(UpdateIncomeRequest request, CancellationToken cancellationToken)
    {
        var income = await incomeRepository.GetByIdAsync(request.IncomeId);
        if (income is null)
            return CommandResponse.Failure<Unit>("Ingreso no encontrado.", ErrorType.NotFound);

        income.Update(request.Description.Trim(), request.Amount, request.Date);
        await unitOfWork.SaveChangesAsync();

        return CommandResponse.Success(Unit.Value);
    }
}
