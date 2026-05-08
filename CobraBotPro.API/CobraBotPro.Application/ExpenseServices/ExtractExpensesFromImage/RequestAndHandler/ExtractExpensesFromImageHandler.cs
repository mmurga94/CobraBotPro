using CobraBotPro.Application.ExpenseServices.ExtractExpensesFromImage.Models;
using CobraBotPro.Application.Services;
using CobraBotPro.Domain.Entities;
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

        var lookbackStart = minDate.AddMonths(-1);
        var lookbackEnd = minDate.AddDays(-1);
        var lookbackExpenses = await expenseRepository.GetExpensesByUserAsync(lookbackStart, lookbackEnd);

        var categoryByDescription = lookbackExpenses
            .Where(e => e.CategoryId.HasValue)
            .GroupBy(e => e.Description.Trim().ToLower())
            .ToDictionary(g => g.Key, g => g.OrderByDescending(e => e.Date).First());

        return itemsList.Select(i =>
        {
            var key = i.Description.Trim().ToLower();
            var matched = categoryByDescription.GetValueOrDefault(key);

            var isDuplicate = existingExpenses.Any(e =>
                    string.Equals(e.Description.Trim(), i.Description.Trim(), StringComparison.OrdinalIgnoreCase) &&
                    e.Amount == i.Amount &&
                    e.Date.Date == i.Date.Date);

            Expense? posibleDuplicateExpense = default;

            if (!isDuplicate)
            {
                var lookbackStart = i.Date.AddDays(-2);
                var lookbackEnd = i.Date.AddDays(2);
                posibleDuplicateExpense = existingExpenses.FirstOrDefault(e =>
                    e.Amount == i.Amount &&
                    e.Date.Date >= lookbackStart.Date &&
                    e.Date.Date <= lookbackEnd.Date);
            }

            return new ExtractedExpenseItemResponse
            {
                Description = i.Description,
                Amount = i.Amount,
                Date = i.Date,
                Currency = i.Currency,
                IsDuplicate = isDuplicate,
                PosibleDuplicateExpense = posibleDuplicateExpense != null ? new PosibleDuplicateItemModel
                {
                    Description = posibleDuplicateExpense.Description,
                    Amount = posibleDuplicateExpense.Amount,
                    Date = posibleDuplicateExpense.Date,
                    Currency = posibleDuplicateExpense.Currency.ToString(),
                } : null,
                AutoCategoryId = matched?.CategoryId,
                AutoCategoryName = matched?.Category?.Name,
                AutoCategoryColor = matched?.Category?.Color,
                AutoCategoryIcon = matched?.Category?.Icon,
            };
        });
    }
}
