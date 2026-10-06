using CobraBotPro.Application.ExpenseServices.Analysis;
using CobraBotPro.Application.ExpenseServices.AskExpenseAnalyst;
using CobraBotPro.Application.ExpenseServices.GetExpenseAnalysis.Models;
using MediatR;

namespace CobraBotPro.Application.ExpenseServices.GetExpenseAnalysis.RequestAndHandler;

public class GetExpenseAnalysisHandler(ExpenseAnalystData data) : IRequestHandler<GetExpenseAnalysisRequest, GetExpenseAnalysisResponse>
{
    /// <summary>El mes en curso y los 12 anteriores: 12 meses completos para comparar.</summary>
    private const int Months = 13;

    public async Task<GetExpenseAnalysisResponse> Handle(GetExpenseAnalysisRequest request, CancellationToken cancellationToken)
    {
        var today = data.Today;
        var from = SpendingAnalysis.MonthStart(today).AddMonths(-(Months - 1));
        // Hasta fin de mes: las cuotas con fecha futura del mes en curso ya cuentan en su total.
        var (expenses, unknownCount) = await data.LoadAnalysisExpensesAsync(from, SpendingAnalysis.MonthEnd(today));
        return ExpenseAnalysisOverview.Build(expenses, unknownCount, today, await data.GetLocalCurrencyAsync());
    }
}
