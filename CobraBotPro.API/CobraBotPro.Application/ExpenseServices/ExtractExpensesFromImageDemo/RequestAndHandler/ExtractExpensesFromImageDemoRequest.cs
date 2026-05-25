using CobraBotPro.Application.ExpenseServices.ExtractExpensesFromImage.Models;
using MediatR;

namespace CobraBotPro.Application.ExpenseServices.ExtractExpensesFromImageDemo.RequestAndHandler;

// Variante pública (sin usuario) usada por el onboarding: solo extrae los items de la
// imagen; NO consulta gastos del usuario ni detecta duplicados/auto-categoría.
public class ExtractExpensesFromImageDemoRequest : IRequest<IEnumerable<ExtractedExpenseItemResponse>>
{
    public required Stream ImageStream { get; init; }
    public required string ContentType { get; init; }
    public string LocalCurrency { get; init; } = "PEN";
}
