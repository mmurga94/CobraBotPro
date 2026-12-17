using CobraBotPro.Application.ExpenseServices.AskExpenseAnalyst.Models;
using CobraBotPro.Application.Services;
using MediatR;

namespace CobraBotPro.Application.ExpenseServices.AskExpenseAnalyst.RequestAndHandler;

public class AskExpenseAnalystHandler(IExpenseAnalystJobs jobs, ICurrentUserService currentUserService)
    : IRequestHandler<AskExpenseAnalystRequest, AskExpenseAnalystResponse>
{
    public async Task<AskExpenseAnalystResponse> Handle(AskExpenseAnalystRequest request, CancellationToken cancellationToken)
    {
        var result = await jobs.GetOrStartAsync(
            currentUserService.GetCurrentUserId(), request.RequestId, request.Messages, cancellationToken);

        return new AskExpenseAnalystResponse
        {
            Status = result.Status switch
            {
                AnalystJobStatus.Done => "done",
                AnalystJobStatus.Failed => "failed",
                _ => "pending",
            },
            Answer = result.Answer,
            Remaining = result.Remaining,
            BudgetsChanged = result.BudgetsChanged,
        };
    }
}
