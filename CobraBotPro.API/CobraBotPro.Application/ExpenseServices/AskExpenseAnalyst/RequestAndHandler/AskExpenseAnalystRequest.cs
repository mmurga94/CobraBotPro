using CobraBotPro.Application.ExpenseServices.AskExpenseAnalyst.Models;
using CobraBotPro.Application.Services;
using MediatR;

namespace CobraBotPro.Application.ExpenseServices.AskExpenseAnalyst.RequestAndHandler;

public class AskExpenseAnalystRequest : IRequest<AskExpenseAnalystResponse>
{
    /// <summary>Conversación completa (la guarda la app); el último mensaje es la pregunta.</summary>
    public IReadOnlyList<AnalystMessage> Messages { get; init; } = [];
}
