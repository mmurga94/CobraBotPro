using CobraBotPro.Application.ExpenseServices.Analysis;
using CobraBotPro.Application.ExpenseServices.AskExpenseAnalyst;
using CobraBotPro.Application.ExpenseServices.GetSpendingComparison.Models;
using MediatR;

namespace CobraBotPro.Application.ExpenseServices.GetSpendingComparison.RequestAndHandler;

public class GetSpendingComparisonHandler(ExpenseAnalystData data) : IRequestHandler<GetSpendingComparisonRequest, GetSpendingComparisonResponse>
{
    public async Task<GetSpendingComparisonResponse> Handle(GetSpendingComparisonRequest request, CancellationToken cancellationToken)
    {
        // Un mes: él y los 5 anteriores (el anterior, el promedio y la proyección). Una semana: ella y la anterior.
        var from = request.Period == AnalysisPeriod.Month
            ? SpendingAnalysis.MonthStart(request.StartDate).AddMonths(-(SpendingComparison.AverageMonths - 1))
            : request.StartDate.AddDays(-7);
        var (expenses, _) = await data.LoadAnalysisExpensesAsync(from, request.EndDate);
        return SpendingComparison.Build(expenses, request.Period, request.StartDate, request.EndDate, data.Today);
    }
}
