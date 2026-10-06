using CobraBotPro.Application.ExpenseServices.Analysis;
using CobraBotPro.Application.ExpenseServices.GetSpendingComparison.Models;
using MediatR;

namespace CobraBotPro.Application.ExpenseServices.GetSpendingComparison.RequestAndHandler;

public class GetSpendingComparisonRequest : IRequest<GetSpendingComparisonResponse>
{
    public AnalysisPeriod Period { get; init; }

    /// <summary>Primer día del mes o lunes de la semana que se está mirando.</summary>
    public DateOnly StartDate { get; init; }

    public DateOnly EndDate { get; init; }
}
