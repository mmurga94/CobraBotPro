using CobraBotPro.Application.Common;
using CobraBotPro.Application.Enums;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.PendingExpenseServices.DiscardPendingExpense.RequestAndHandler;

public class DiscardPendingExpenseHandler(
    IPendingExpenseRepository pendingExpenseRepository,
    IUnitOfWork unitOfWork)
    : IRequestHandler<DiscardPendingExpenseRequest, CommandResponse<Unit>>
{
    public async Task<CommandResponse<Unit>> Handle(DiscardPendingExpenseRequest request, CancellationToken cancellationToken)
    {
        var pending = await pendingExpenseRepository.GetByIdAsync(request.PendingExpenseId);
        if (pending is null)
            return CommandResponse.Failure<Unit>("El gasto pendiente no existe.", ErrorType.NotFound);

        pending.Discard();
        // El correo solo servía para revisarlo.
        await pendingExpenseRepository.RemoveEmailAsync(pending.Id);
        await unitOfWork.SaveChangesAsync();

        return CommandResponse.Success(Unit.Value);
    }
}
