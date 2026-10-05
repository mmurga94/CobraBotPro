using CobraBotPro.API.ExpenseAnalystController.Dtos;
using CobraBotPro.Application.ExpenseServices.AskExpenseAnalyst.Models;
using CobraBotPro.Application.ExpenseServices.AskExpenseAnalyst.RequestAndHandler;
using CobraBotPro.Application.Services;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CobraBotPro.API.ExpenseAnalystController;

[Route("api/expense-analyst")]
[ApiController]
[Authorize]
public class ExpenseAnalystController(IMediator mediator) : ControllerBase
{
    [HttpPost("chat")]
    public async Task<AskExpenseAnalystResponse> Chat([FromBody] AskExpenseAnalystDto dto, CancellationToken cancellationToken)
    {
        return await mediator.Send(new AskExpenseAnalystRequest
        {
            RequestId = dto.RequestId,
            Messages = dto.Messages.Select(m => new AnalystMessage(m.Role, m.Content)).ToList(),
        }, cancellationToken);
    }
}
