using CobraBotPro.Application.BudgetServices.GetBudgets.Models;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.BudgetServices.GetBudgets.RequestAndHandler;

public class GetBudgetsHandler(IBudgetRepository budgetRepository)
    : IRequestHandler<GetBudgetsRequest, IEnumerable<GetBudgetsResponse>>
{
    public async Task<IEnumerable<GetBudgetsResponse>> Handle(GetBudgetsRequest request, CancellationToken cancellationToken)
    {
        IEnumerable<Budget> budgets = await budgetRepository.GetByUserAsync();

        return budgets.Select(b => new GetBudgetsResponse
        {
            Id = b.Id,
            CategoryId = b.CategoryId,
            Amount = b.Amount,
            CategoryName = b.Category?.Name ?? string.Empty,
            CategoryColor = b.Category?.Color ?? string.Empty,
            CategoryIcon = b.Category?.Icon ?? "pricetag",
        });
    }
}
