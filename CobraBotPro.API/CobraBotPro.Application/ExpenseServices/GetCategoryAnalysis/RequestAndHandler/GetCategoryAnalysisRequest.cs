using CobraBotPro.Application.ExpenseServices.GetCategoryAnalysis.Models;
using MediatR;

namespace CobraBotPro.Application.ExpenseServices.GetCategoryAnalysis.RequestAndHandler;

public class GetCategoryAnalysisRequest : IRequest<GetCategoryAnalysisResponse?>
{
    /// <summary>'cat:&lt;id&gt;', 'super:&lt;id&gt;' o 'none'.</summary>
    public string Key { get; init; } = string.Empty;
}
