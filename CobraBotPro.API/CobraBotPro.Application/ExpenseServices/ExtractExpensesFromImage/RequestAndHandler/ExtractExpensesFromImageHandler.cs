using CobraBotPro.Application.ExpenseServices.ExtractExpensesFromImage.Models;
using CobraBotPro.Application.Services;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;

namespace CobraBotPro.Application.ExpenseServices.ExtractExpensesFromImage.RequestAndHandler;

public class ExtractExpensesFromImageHandler(
    IExpenseImageExtractorService extractorService,
    IExpenseRepository expenseRepository)
    : IRequestHandler<ExtractExpensesFromImageRequest, IEnumerable<ExtractedExpenseItemResponse>>
{
    public async Task<IEnumerable<ExtractedExpenseItemResponse>> Handle(ExtractExpensesFromImageRequest request, CancellationToken cancellationToken)
    {
        var items = await extractorService.ExtractAsync(request.ImageStream, request.ContentType, request.LocalCurrency);

        var itemsList = items.ToList();
        var minDate = itemsList.Min(i => i.Date.Date);
        var maxDate = itemsList.Max(i => i.Date.Date);
        var existingExpenses = await expenseRepository.GetExpensesByUserAsync(minDate, maxDate);

        return itemsList.Select(i => new ExtractedExpenseItemResponse
        {
            Description = i.Description,
            Amount = i.Amount,
            Date = i.Date,
            Currency = i.Currency,
            IsDuplicate = existingExpenses.Any(e =>
                string.Equals(e.Description.Trim(), i.Description.Trim(), StringComparison.OrdinalIgnoreCase) &&
                e.Amount == i.Amount &&
                e.Date.Date == i.Date.Date),
        });
    }
}
