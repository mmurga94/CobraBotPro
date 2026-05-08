using CobraBotPro.Domain.Enums;

namespace CobraBotPro.Application.ExpenseServices.ExtractExpensesFromImage.Models;

public class PosibleDuplicateItemModel
{
    public string Description { get; init; } = string.Empty;
    public decimal Amount { get; init; }
    public DateTime Date { get; init; }
    public string Currency { get; init; } = string.Empty;
}

