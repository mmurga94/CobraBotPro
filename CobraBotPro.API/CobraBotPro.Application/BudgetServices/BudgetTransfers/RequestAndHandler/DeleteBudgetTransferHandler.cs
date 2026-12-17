using CobraBotPro.Application.Common;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.BudgetServices.BudgetTransfers.RequestAndHandler;

public class DeleteBudgetTransferHandler(IBudgetTransferRepository transferRepository)
    : IRequestHandler<DeleteBudgetTransferRequest, CommandResponse<Unit>>
{
    public async Task<CommandResponse<Unit>> Handle(DeleteBudgetTransferRequest request, CancellationToken cancellationToken)
    {
        await transferRepository.DeleteAsync(request.Id);
        return CommandResponse.Success(Unit.Value);
    }
}
