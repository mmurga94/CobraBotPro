using CobraBotPro.Application.ExpenseServices.Common;
using CobraBotPro.Domain.Entities;

namespace CobraBotPro.Application.PendingExpenseServices.GetPendingExpenses.Models;

internal static class Mapper
{
    internal static GetPendingExpensesResponse ToResponse(this PendingExpense pending, ExpenseDuplicateMatch duplicate)
        => new()
        {
            Id = pending.Id,
            Description = pending.Description,
            Amount = pending.Amount,
            Date = pending.Date,
            Currency = pending.Currency.ToString(),
            Detail = pending.Detail,
            IsDuplicate = duplicate.IsDuplicate,
            PosibleDuplicateExpense = duplicate.PosibleDuplicate.ToModel(),
            Source = pending.Source.ToString(),
            SuggestedCategoryId = pending.SuggestedCategoryId,
            SuggestedCategoryName = pending.SuggestedCategory?.Name,
            SuggestedCategoryColor = pending.SuggestedCategory?.Color,
            SuggestedCategoryIcon = pending.SuggestedCategory?.Icon,
            PaymentMethodId = pending.PaymentMethodId,
        };
}
