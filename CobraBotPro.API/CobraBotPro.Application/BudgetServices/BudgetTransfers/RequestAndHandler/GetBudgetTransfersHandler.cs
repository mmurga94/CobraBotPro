using CobraBotPro.Application.BudgetServices.BudgetTransfers.Models;
using CobraBotPro.Application.BudgetServices.Common;
using CobraBotPro.Application.Common;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.BudgetServices.BudgetTransfers.RequestAndHandler;

public class GetBudgetTransfersHandler(IBudgetRepository budgetRepository, IBudgetTransferRepository transferRepository)
    : IRequestHandler<GetBudgetTransfersRequest, IEnumerable<BudgetTransferResponse>>
{
    public async Task<IEnumerable<BudgetTransferResponse>> Handle(GetBudgetTransfersRequest request, CancellationToken cancellationToken)
    {
        var month = request.Month ?? PeruClock.Today;
        var transfers = await transferRepository.GetByMonthAsync(new DateOnly(month.Year, month.Month, 1));
        var names = (await budgetRepository.GetByUserAsync()).ToDictionary(b => b.Id, BudgetCalculator.Name);

        return transfers.Select(t => new BudgetTransferResponse
        {
            Id = t.Id,
            Month = t.Month,
            FromBudgetId = t.FromBudgetId,
            FromName = names.GetValueOrDefault(t.FromBudgetId, string.Empty),
            ToBudgetId = t.ToBudgetId,
            ToName = names.GetValueOrDefault(t.ToBudgetId, string.Empty),
            Amount = t.Amount,
            CreatedAt = t.CreatedAt,
        }).ToList();
    }
}
