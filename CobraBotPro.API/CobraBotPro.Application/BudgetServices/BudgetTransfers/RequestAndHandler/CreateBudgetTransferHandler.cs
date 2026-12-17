using CobraBotPro.Application.BudgetServices.BudgetTransfers.Models;
using CobraBotPro.Application.BudgetServices.Common;
using CobraBotPro.Application.Common;
using CobraBotPro.Application.Enums;
using CobraBotPro.Application.ExpenseServices.Analysis;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.BudgetServices.BudgetTransfers.RequestAndHandler;

/// <summary>
/// Pasa plata de un presupuesto a otro solo por un mes: para un gasto que no estaba en el plan, se elige de qué
/// otra partida sale en vez de pasarse.
/// </summary>
public class CreateBudgetTransferHandler(
    IBudgetRepository budgetRepository,
    IBudgetTransferRepository transferRepository,
    IUserSettingsRepository userSettingsRepository,
    IUnitOfWork unitOfWork)
    : IRequestHandler<CreateBudgetTransferRequest, CommandResponse<CreateBudgetTransferResponse>>
{
    public async Task<CommandResponse<CreateBudgetTransferResponse>> Handle(CreateBudgetTransferRequest request, CancellationToken cancellationToken)
    {
        var amount = Math.Round(request.Amount, 2);
        if (amount <= 0)
            return Failure("El monto debe ser mayor a 0.");
        if (request.FromBudgetId == request.ToBudgetId)
            return Failure("Elige otro presupuesto para mover la plata.");

        var budgets = (await budgetRepository.GetByUserAsync()).ToDictionary(b => b.Id);
        if (!budgets.TryGetValue(request.FromBudgetId, out var from) || !budgets.ContainsKey(request.ToBudgetId))
            return CommandResponse.Failure<CreateBudgetTransferResponse>("El presupuesto no existe.", ErrorType.NotFound);

        var day = request.Month ?? PeruClock.Today;
        var month = new DateOnly(day.Year, day.Month, 1);
        var transfers = await transferRepository.GetByMonthAsync(month);
        var fromMonthAmount = from.Amount + BudgetCalculator.Transferred(from.Id, transfers);
        if (amount > fromMonthAmount)
        {
            var currency = (await userSettingsRepository.GetByUserIdAsync() ?? UserSettings.CreateDefault()).LocalCurrency.ToString();
            return Failure($"De {BudgetCalculator.Name(from)} puedes mover hasta {AnalysisMoney.Format(Math.Max(fromMonthAmount, 0), currency)} ese mes.");
        }

        var created = await transferRepository.CreateAsync(
            BudgetTransfer.Create(month, request.FromBudgetId, request.ToBudgetId, amount, DateTime.UtcNow));
        await unitOfWork.SaveChangesAsync();

        return CommandResponse.Success(new CreateBudgetTransferResponse { Id = created.Id });
    }

    private static CommandResponse<CreateBudgetTransferResponse> Failure(string message)
        => CommandResponse.Failure<CreateBudgetTransferResponse>(message, ErrorType.BadRequest);
}
