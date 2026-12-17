using CobraBotPro.Application.BudgetServices.Common;
using CobraBotPro.Application.BudgetServices.GetBudgetAverages.Models;
using CobraBotPro.Application.Common;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.BudgetServices.GetBudgetAverages.RequestAndHandler;

public class GetBudgetAveragesHandler(BudgetData budgetData, IExpenseCategoryRepository categoryRepository)
    : IRequestHandler<GetBudgetAveragesRequest, GetBudgetAveragesResponse>
{
    public const int Months = 3;

    public async Task<GetBudgetAveragesResponse> Handle(GetBudgetAveragesRequest request, CancellationToken cancellationToken)
    {
        var lastMonth = new DateOnly(PeruClock.Today.Year, PeruClock.Today.Month, 1).AddMonths(-1);
        var from = lastMonth.AddMonths(-(Months - 1));
        var to = lastMonth.AddMonths(1).AddDays(-1);

        var expenses = await budgetData.LoadExpensesAsync(from, to, await budgetData.GetLocalCurrencyAsync());
        var categories = (await categoryRepository.GetByUserAsync()).ToList();
        return Calculate(expenses, categories, from, to);
    }

    /// <summary>
    /// Los meses sin ningún gasto antes del primero que tiene alguno no cuentan: son de antes de usar la app, y
    /// bajarían el promedio. Los gastos en otra moneda sin tipo de cambio no suman.
    /// </summary>
    public static GetBudgetAveragesResponse Calculate(
        IReadOnlyList<BudgetExpense> expenses,
        IReadOnlyList<ExpenseCategory> categories,
        DateOnly from,
        DateOnly to)
    {
        if (expenses.Count == 0) return new GetBudgetAveragesResponse();

        var firstDate = expenses.Min(e => e.Date);
        var start = new DateOnly(firstDate.Year, firstDate.Month, 1);
        var months = (to.Year - start.Year) * 12 + to.Month - start.Month + 1;

        var totals = expenses
            .Where(e => e.CategoryId.HasValue && e.LocalAmount.HasValue)
            .GroupBy(e => e.CategoryId!.Value)
            .ToDictionary(g => g.Key, g => g.Sum(e => e.LocalAmount!.Value));

        decimal Average(decimal total) => Math.Round(total / months, 2);

        return new GetBudgetAveragesResponse
        {
            Months = months,
            From = start,
            To = to,
            Categories = categories
                .Select(c => new CategoryAverage(c.Id, Average(totals.GetValueOrDefault(c.Id))))
                .ToList(),
            SuperCategories = categories
                .Where(c => c.SuperCategoryId.HasValue)
                .GroupBy(c => c.SuperCategoryId!.Value)
                .Select(g => new SuperCategoryAverage(g.Key, Average(g.Sum(c => totals.GetValueOrDefault(c.Id)))))
                .ToList(),
        };
    }
}
