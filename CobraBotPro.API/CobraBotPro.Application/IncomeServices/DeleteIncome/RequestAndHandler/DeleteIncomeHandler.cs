using CobraBotPro.Application.Common;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.IncomeServices.DeleteIncome.RequestAndHandler;

public class DeleteIncomeHandler(IIncomeRepository incomeRepository)
    : IRequestHandler<DeleteIncomeRequest, CommandResponse<Unit>>
{
    public async Task<CommandResponse<Unit>> Handle(DeleteIncomeRequest request, CancellationToken cancellationToken)
    {
        await incomeRepository.DeleteAsync(request.IncomeId);
        return CommandResponse.Success(Unit.Value);
    }
}
