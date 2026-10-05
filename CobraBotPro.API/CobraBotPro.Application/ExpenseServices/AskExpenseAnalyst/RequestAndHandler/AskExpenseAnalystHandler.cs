using CobraBotPro.Application.ExpenseServices.AskExpenseAnalyst.Models;
using CobraBotPro.Application.Services;
using MediatR;

namespace CobraBotPro.Application.ExpenseServices.AskExpenseAnalyst.RequestAndHandler;

public class AskExpenseAnalystHandler(ExpenseAnalystData data, IExpenseAnalystService analystService)
    : IRequestHandler<AskExpenseAnalystRequest, AskExpenseAnalystResponse>
{
    public async Task<AskExpenseAnalystResponse> Handle(AskExpenseAnalystRequest request, CancellationToken cancellationToken)
    {
        // Solo lo básico va en el prompt (moneda, fecha, categorías); los gastos y presupuestos los
        // consulta el modelo con sus herramientas, del período que necesite para la pregunta.
        var context = await data.GetContextAsync();
        var answer = await analystService.AnswerAsync(context, request.Messages, cancellationToken);

        return new AskExpenseAnalystResponse { Answer = answer };
    }
}
