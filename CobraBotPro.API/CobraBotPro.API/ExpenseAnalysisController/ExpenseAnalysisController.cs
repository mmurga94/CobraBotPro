using CobraBotPro.Application.ExpenseServices.Analysis;
using CobraBotPro.Application.ExpenseServices.GetCategoryAnalysis.Models;
using CobraBotPro.Application.ExpenseServices.GetCategoryAnalysis.RequestAndHandler;
using CobraBotPro.Application.ExpenseServices.GetExpenseAnalysis.Models;
using CobraBotPro.Application.ExpenseServices.GetExpenseAnalysis.RequestAndHandler;
using CobraBotPro.Application.ExpenseServices.GetSpendingComparison.Models;
using CobraBotPro.Application.ExpenseServices.GetSpendingComparison.RequestAndHandler;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CobraBotPro.API.ExpenseAnalysisController;

/// <summary>Tab Analizar de la app: los cálculos se hacen acá, la app solo los muestra.</summary>
[Route("api/expense-analysis")]
[ApiController]
[Authorize]
public class ExpenseAnalysisController(IMediator mediator) : ControllerBase
{
    /// <summary>Tendencias de 6 y 12 meses, hábitos de cada rango, insights y pagos fijos.</summary>
    [HttpGet]
    public async Task<GetExpenseAnalysisResponse> GetAnalysis(CancellationToken cancellationToken)
    {
        return await mediator.Send(new GetExpenseAnalysisRequest(), cancellationToken);
    }

    /// <summary>El mes o la semana que se mira en el Resumen contra el anterior.</summary>
    [HttpGet("comparison")]
    public async Task<GetSpendingComparisonResponse> GetComparison(
        [FromQuery] AnalysisPeriod period, [FromQuery] DateOnly startDate, [FromQuery] DateOnly endDate, CancellationToken cancellationToken)
    {
        return await mediator.Send(new GetSpendingComparisonRequest
        {
            Period = period,
            StartDate = startDate,
            EndDate = endDate,
        }, cancellationToken);
    }

    /// <summary>Detalle de 'cat:&lt;id&gt;', 'super:&lt;id&gt;' o 'none'.</summary>
    [HttpGet("category")]
    public async Task<ActionResult<GetCategoryAnalysisResponse>> GetCategory([FromQuery] string key, CancellationToken cancellationToken)
    {
        var result = await mediator.Send(new GetCategoryAnalysisRequest { Key = key }, cancellationToken);
        return result is null ? NotFound(new { error = "Esa categoría ya no existe." }) : result;
    }
}
