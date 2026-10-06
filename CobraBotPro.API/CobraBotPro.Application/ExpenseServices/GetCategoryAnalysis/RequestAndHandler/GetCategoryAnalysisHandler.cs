using CobraBotPro.Application.ExpenseServices.Analysis;
using CobraBotPro.Application.ExpenseServices.AskExpenseAnalyst;
using CobraBotPro.Application.ExpenseServices.GetCategoryAnalysis.Models;
using MediatR;

namespace CobraBotPro.Application.ExpenseServices.GetCategoryAnalysis.RequestAndHandler;

public class GetCategoryAnalysisHandler(ExpenseAnalystData data) : IRequestHandler<GetCategoryAnalysisRequest, GetCategoryAnalysisResponse?>
{
    public async Task<GetCategoryAnalysisResponse?> Handle(GetCategoryAnalysisRequest request, CancellationToken cancellationToken)
    {
        var scope = CategoryAnalysis.ResolveScope(request.Key, await data.GetCategoriesAsync());
        if (scope is null) return null;

        var today = data.Today;
        var (expenses, _) = await data.LoadAnalysisExpensesAsync(
            SpendingAnalysis.MonthStart(today).AddMonths(-12), SpendingAnalysis.MonthEnd(today));
        return CategoryAnalysis.Build(expenses, scope, today);
    }
}
