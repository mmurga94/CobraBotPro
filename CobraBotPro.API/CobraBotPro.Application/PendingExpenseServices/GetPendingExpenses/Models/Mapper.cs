using CobraBotPro.Domain.Entities;

namespace CobraBotPro.Application.PendingExpenseServices.GetPendingExpenses.Models;

internal static class Mapper
{
    internal static GetPendingExpensesResponse ToResponse(this PendingExpense pending, bool isDuplicate, bool hasEmail)
        => new()
        {
            Id = pending.Id,
            Description = pending.Description,
            Amount = pending.Amount,
            Date = pending.Date,
            Time = pending.Time,
            HasEmail = hasEmail,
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
