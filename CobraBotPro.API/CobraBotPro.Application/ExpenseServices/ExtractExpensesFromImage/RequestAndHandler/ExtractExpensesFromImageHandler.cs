using CobraBotPro.Application.ExpenseServices.ExtractExpensesFromImage.Models;
using CobraBotPro.Application.Services;
using MediatR;

namespace CobraBotPro.Application.ExpenseServices.ExtractExpensesFromImage.RequestAndHandler;

public class ExtractExpensesFromImageHandler(IExpenseImageExtractorService extractorService)
    : IRequestHandler<ExtractExpensesFromImageRequest, IEnumerable<ExtractedExpenseItemResponse>>
{
    public async Task<IEnumerable<ExtractedExpenseItemResponse>> Handle(ExtractExpensesFromImageRequest request, CancellationToken cancellationToken)
    {
        var items = await extractorService.ExtractAsync(request.ImageStream, request.ContentType, request.LocalCurrency);

        return items.Select(i => new ExtractedExpenseItemResponse
        {
            Description = i.Description,
            Amount = i.Amount,
            Date = i.Date,
            Currency = i.Currency,
        });
    }
}
