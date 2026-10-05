using CobraBotPro.Application.ExpenseServices.AskExpenseAnalyst;
using CobraBotPro.Application.ExpenseServices.CheckSpend.Models;
using CobraBotPro.Application.Services;
using MediatR;

namespace CobraBotPro.Application.ExpenseServices.CheckSpend.RequestAndHandler;

/// <summary>
/// Corre dentro del request, sin la cola de <see cref="IExpenseAnalystJobs"/>: es una sola llamada al
/// modelo con poco razonamiento, responde en segundos.
/// </summary>
public class CheckSpendHandler(ExpenseAnalystData data, IExpenseAnalystService analyst)
    : IRequestHandler<CheckSpendRequest, CheckSpendResponse>
{
    public async Task<CheckSpendResponse> Handle(CheckSpendRequest request, CancellationToken cancellationToken)
    {
        var check = await analyst.CheckSpendAsync(
            await data.GetContextAsync(), await data.GetSpendCheckDataAsync(), request.Question.Trim(), cancellationToken);

        return new CheckSpendResponse { Verdict = check.Verdict, MaxAmount = check.MaxAmount, Reason = check.Reason };
    }
}
