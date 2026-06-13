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
            SuperCategoryId = b.SuperCategoryId,
            Amount = b.Amount,
            CategoryName = b.Category?.Name,
            CategoryColor = b.Category?.Color,
            CategoryIcon = b.Category?.Icon,
            SuperCategoryName = b.SuperCategory?.Name,
            SuperCategoryColor = b.SuperCategory?.Color,
            SuperCategoryIcon = b.SuperCategory?.Icon,
        });
    }
}
