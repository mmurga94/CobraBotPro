using CobraBotPro.Application.BudgetServices.Common;
using CobraBotPro.Application.BudgetServices.GetBudgets.Models;
using CobraBotPro.Application.Common;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.BudgetServices.GetBudgets.RequestAndHandler;

public class GetBudgetsHandler(IBudgetRepository budgetRepository, IBudgetTransferRepository transferRepository)
    : IRequestHandler<GetBudgetsRequest, IEnumerable<GetBudgetsResponse>>
{
    public async Task<IEnumerable<GetBudgetsResponse>> Handle(GetBudgetsRequest request, CancellationToken cancellationToken)
    {
        IEnumerable<Budget> budgets = await budgetRepository.GetByUserAsync();
        var month = request.Month ?? PeruClock.Today;
        var transfers = (await transferRepository.GetByMonthAsync(new DateOnly(month.Year, month.Month, 1))).ToList();

        return budgets.Select(b =>
        {
            var transferred = BudgetCalculator.Transferred(b.Id, transfers);
            return new GetBudgetsResponse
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
                Kind = b.Kind,
                WeeklyAmount = b.WeeklyAmount,
                IsPool = b.IsPool,
                Name = b.Name,
                Color = b.Color,
                Icon = b.Icon,
                CategoryIds = b.PoolCategories.Select(c => c.Id).Order().ToList(),
                Transferred = transferred,
                MonthAmount = b.Amount + transferred,
            };
        });
    }
}
