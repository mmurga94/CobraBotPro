using CobraBotPro.Domain.Entities;

namespace CobraBotPro.Application.ExpenseServices.Common;

internal static class PosibleDuplicateItemMapper
{
    internal static PosibleDuplicateItemModel? ToModel(this Expense? expense)
    {
        if (expense == null) return null;

        return new PosibleDuplicateItemModel
        {
            Description = expense.Description,
            Amount = expense.Amount,
            Date = expense.Date,
            Currency = expense.Currency.ToString(),
        };
    }
}


