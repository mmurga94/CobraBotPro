using CobraBotPro.Application.ExpenseServices.ExtractExpensesFromImage.Models;
using MediatR;

namespace CobraBotPro.Application.ExpenseServices.ExtractExpensesFromImage.RequestAndHandler;

public class ExtractExpensesFromImageRequest : IRequest<IEnumerable<ExtractedExpenseItemResponse>>
{
    public required Stream ImageStream { get; init; }
    public required string ContentType { get; init; }
    public string LocalCurrency { get; init; } = "PEN";
}
