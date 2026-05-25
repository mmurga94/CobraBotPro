using CobraBotPro.Application.ExpenseServices.ExtractExpensesFromImage.Models;
using CobraBotPro.Application.Services;
using MediatR;

namespace CobraBotPro.Application.ExpenseServices.ExtractExpensesFromImageDemo.RequestAndHandler;

public class ExtractExpensesFromImageDemoHandler(IExpenseImageExtractorService extractorService)
    : IRequestHandler<ExtractExpensesFromImageDemoRequest, IEnumerable<ExtractedExpenseItemResponse>>
{
    public async Task<IEnumerable<ExtractedExpenseItemResponse>> Handle(ExtractExpensesFromImageDemoRequest request, CancellationToken cancellationToken)
    {
        var items = await extractorService.ExtractAsync(request.ImageStream, request.ContentType, request.LocalCurrency);

        // Sin detección de duplicados ni auto-categoría: el demo no tiene usuario ni gastos previos.
        return items.Select(i => new ExtractedExpenseItemResponse
        {
            Description = i.Description,
            Amount = i.Amount,
            Date = i.Date,
            Currency = i.Currency,
        }).ToList();
    }
}
