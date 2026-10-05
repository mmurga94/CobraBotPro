using System.Diagnostics;
using CobraBotPro.Application.ExpenseServices.Common;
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
        if (itemsList.Count == 0) return [];

        var minDate = itemsList.Min(i => i.Date.Date.AddDays(-ExpenseDuplicateFinder.WindowDays));
        var maxDate = itemsList.Max(i => i.Date.Date.AddDays(ExpenseDuplicateFinder.WindowDays));

        var dupSw = Stopwatch.StartNew();
        var existingExpenses = await expenseRepository.GetExpensesByUserAsync(minDate, maxDate);
        dupSw.Stop();

        var lookbackStart = minDate.AddMonths(-1);
        var lookbackEnd = minDate.AddDays(-1);
        var lookbackSw = Stopwatch.StartNew();
        var lookbackExpenses = await expenseRepository.GetExpensesByUserAsync(lookbackStart, lookbackEnd);
        lookbackSw.Stop();

        var categorySuggestions = CategorySuggestionIndex.Build(lookbackExpenses);

        var result = itemsList.Select(i =>
        {
            var matched = categorySuggestions.Find(i.Description);
            var duplicate = ExpenseDuplicateFinder.Find(existingExpenses, i.Description, i.Amount, i.Date, i.Currency);

            return new ExtractedExpenseItemResponse
            {
                Description = i.Description,
                Amount = i.Amount,
                Date = i.Date,
                Currency = i.Currency,
                IsDuplicate = duplicate.IsDuplicate,
                PosibleDuplicateExpense = duplicate.PosibleDuplicate.ToModel(),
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