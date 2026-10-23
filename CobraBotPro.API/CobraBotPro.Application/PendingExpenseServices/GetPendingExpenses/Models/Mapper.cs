using CobraBotPro.Domain.Entities;

namespace CobraBotPro.Application.PendingExpenseServices.GetPendingExpenses.Models;

internal static class Mapper
{
    internal static GetPendingExpensesResponse ToResponse(this PendingExpense pending, bool isDuplicate)
        => new()
        {
            Id = pending.Id,
            Description = pending.Description,
            Amount = pending.Amount,
            Date = pending.Date,
            Currency = pending.Currency.ToString(),
            Detail = pending.Detail,
            IsDuplicate = isDuplicate,
            Source = pending.Source.ToString(),
            SuggestedCategoryId = pending.SuggestedCategoryId,
            SuggestedCategoryName = pending.SuggestedCategory?.Name,
            SuggestedCategoryColor = pending.SuggestedCategory?.Color,
            SuggestedCategoryIcon = pending.SuggestedCategory?.Icon,
            PaymentMethodId = pending.PaymentMethodId,
        };
}
