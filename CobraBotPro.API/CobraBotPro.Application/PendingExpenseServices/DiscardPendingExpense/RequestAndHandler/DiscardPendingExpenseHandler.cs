using CobraBotPro.Application.Common;
using CobraBotPro.Application.Enums;
using CobraBotPro.Domain.Enums;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.PendingExpenseServices.DiscardPendingExpense.RequestAndHandler;

public class DiscardPendingExpenseHandler(
    IPendingExpenseRepository pendingExpenseRepository,
    IUnitOfWork unitOfWork)
    : IRequestHandler<DiscardPendingExpenseRequest, CommandResponse<Unit>>
{
    public Task<CommandResponse<Unit>> Handle(DiscardPendingExpenseRequest request, CancellationToken cancellationToken)
        => unitOfWork.ExecuteInTransactionAsync(() => DiscardAsync(request));

    private async Task<CommandResponse<Unit>> DiscardAsync(DiscardPendingExpenseRequest request)
    {
        // Si se está guardando a la vez, espera a que termine (como ConfirmPendingExpenseHandler).
        var pending = await pendingExpenseRepository.GetByIdForUpdateAsync(request.PendingExpenseId);
        if (pending is null)
            return CommandResponse.Failure<Unit>("El gasto pendiente no existe.", ErrorType.NotFound);

        // Ya es un gasto: descartarlo acá no lo borraría. Descartar dos veces, en cambio, no cambia nada.
        if (pending.Status == PendingExpenseStatus.Confirmed)
            return CommandResponse.Failure<Unit>("Este gasto pendiente ya fue procesado.", ErrorType.BadRequest);

        pending.Discard();
        // El correo solo servía para revisarlo.
        await pendingExpenseRepository.RemoveEmailAsync(pending.Id);
        await unitOfWork.SaveChangesAsync();

        return CommandResponse.Success(Unit.Value);
    }
}
