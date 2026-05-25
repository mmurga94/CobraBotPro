using System.Diagnostics;
using CobraBotPro.Application.ExpenseServices.ExtractExpensesFromImage.Models;
using CobraBotPro.Application.Services;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;
using Microsoft.Extensions.Logging;

namespace CobraBotPro.Application.ExpenseServices.ExtractExpensesFromImage.RequestAndHandler;

public class ExtractExpensesFromImageHandler(
    IExpenseImageExtractorService extractorService,
    IExpenseRepository expenseRepository,
    ILogger<ExtractExpensesFromImageHandler> logger)
    : IRequestHandler<ExtractExpensesFromImageRequest, IEnumerable<ExtractedExpenseItemResponse>>
{
    public async Task<IEnumerable<ExtractedExpenseItemResponse>> Handle(ExtractExpensesFromImageRequest request, CancellationToken cancellationToken)
    {
        var totalSw = Stopwatch.StartNew();

        var extractSw = Stopwatch.StartNew();
        var items = await extractorService.ExtractAsync(request.ImageStream, request.ContentType, request.LocalCurrency);
        extractSw.Stop();

        var itemsList = items.ToList();
        var minDate = itemsList.Min(i => i.Date.Date.AddDays(-2));
        var maxDate = itemsList.Max(i => i.Date.Date.AddDays(2));

        var dupSw = Stopwatch.StartNew();
        var existingExpenses = await expenseRepository.GetExpensesByUserAsync(minDate, maxDate);
        dupSw.Stop();

        var lookbackStart = minDate.AddMonths(-1);
        var lookbackEnd = minDate.AddDays(-1);
        var lookbackSw = Stopwatch.StartNew();
        var lookbackExpenses = await expenseRepository.GetExpensesByUserAsync(lookbackStart, lookbackEnd);
        lookbackSw.Stop();

        var categoryByDescription = lookbackExpenses
            .Where(e => e.CategoryId.HasValue)
            .GroupBy(e => e.Description.Trim().ToLower())
            .ToDictionary(g => g.Key, g => g.OrderByDescending(e => e.Date).First());

        var result = itemsList.Select(i =>
        {
            var key = i.Description.Trim().ToLower();
            var matched = categoryByDescription.GetValueOrDefault(key);

            var isDuplicate = existingExpenses.Any(e =>
                    string.Equals(e.Description.Trim(), i.Description.Trim(), StringComparison.OrdinalIgnoreCase) &&
                    e.Amount == i.Amount &&
                    e.Date.Date == i.Date.Date);

            return new ExtractedExpenseItemResponse
            {
                Description = i.Description,
                Amount = i.Amount,
                Date = i.Date,
                Currency = i.Currency,
                IsDuplicate = isDuplicate,
                PosibleDuplicateExpense = !isDuplicate ? existingExpenses.FirstOrDefault(e => e.Amount == i.Amount)?.ToModel() : null,
                AutoCategoryId = matched?.CategoryId,
                AutoCategoryName = matched?.Category?.Name,
                AutoCategoryColor = matched?.Category?.Color,
                AutoCategoryIcon = matched?.Category?.Icon,
            };
        }).ToList();

        totalSw.Stop();
        logger.LogInformation(
            "Extract expenses handler: total={TotalMs}ms (extractor={ExtractMs}ms, dbDuplicates={DupMs}ms, dbLookback={LookbackMs}ms) for {Count} item(s)",
            totalSw.ElapsedMilliseconds, extractSw.ElapsedMilliseconds, dupSw.ElapsedMilliseconds, lookbackSw.ElapsedMilliseconds, result.Count);

        return result;
    }
}