using CobraBotPro.Application.Common;
using CobraBotPro.Application.Enums;
using CobraBotPro.Application.ExpenseServices.CreateExpense.RequestAndHandler;
using CobraBotPro.Domain.Enums;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.PendingExpenseServices.ConfirmPendingExpense.RequestAndHandler;

public class ConfirmPendingExpenseHandler(
    IPendingExpenseRepository pendingExpenseRepository,
    IMediator mediator,
    IUnitOfWork unitOfWork)
    : IRequestHandler<ConfirmPendingExpenseRequest, CommandResponse<Unit>>
{
    // Se confirma de a una vez: si llega otro "Guardar" del mismo consumo mientras este todavía se guarda, espera y
    // recibe "ya fue procesado" en vez de crear el gasto dos veces.
    public Task<CommandResponse<Unit>> Handle(ConfirmPendingExpenseRequest request, CancellationToken cancellationToken)
        => unitOfWork.ExecuteInTransactionAsync(() => ConfirmAsync(request));

    private async Task<CommandResponse<Unit>> ConfirmAsync(ConfirmPendingExpenseRequest request)
    {
        var pending = await pendingExpenseRepository.GetByIdForUpdateAsync(request.PendingExpenseId);
        if (pending is null)
            return CommandResponse.Failure<Unit>("El gasto pendiente no existe.", ErrorType.NotFound);

        if (pending.Status != PendingExpenseStatus.Pending)
            return CommandResponse.Failure<Unit>("Este gasto pendiente ya fue procesado.", ErrorType.BadRequest);

        // Sin el token de la petición: la app no espera la respuesta y puede cerrarse antes, y el gasto se guarda igual.
        //
        // El cálculo de tipo de cambio y el manejo de tags viven en CreateExpense; no se duplican aquí.
        var result = await mediator.Send(new CreateExpenseRequest
        {
            Amount = request.Amount ?? pending.Amount,
            Description = request.Description ?? pending.Description,
            Date = request.Date ?? pending.Date,
            CategoryId = request.CategoryId ?? pending.SuggestedCategoryId,
            PaymentMethodId = request.PaymentMethodId switch
            {
                null => pending.PaymentMethodId,
                0 => null,
                var id => id,
            },
            Currency = pending.Currency.ToString(),
            Detail = request.Detail,
            TagIds = request.TagIds,
        }, CancellationToken.None);

        if (result.IsFailure)
            return CommandResponse.Failure<Unit>(result.ErrorMessage!, result.ErrorType ?? ErrorType.BadRequest);

        pending.Confirm(result.Data!.ExpenseId);
        // El correo solo servía para revisarlo.
        await pendingExpenseRepository.RemoveEmailAsync(pending.Id);
        await unitOfWork.SaveChangesAsync();

        return CommandResponse.Success(Unit.Value);
    }
}
