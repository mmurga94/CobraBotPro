using CobraBotPro.API.Common;
using CobraBotPro.API.PendingExpenseController.Dtos;
using CobraBotPro.Application.PendingExpenseServices.ConfirmPendingExpense.RequestAndHandler;
using CobraBotPro.Application.PendingExpenseServices.DiscardPendingExpense.RequestAndHandler;
using CobraBotPro.Application.PendingExpenseServices.GetPendingExpenseEmail.Models;
using CobraBotPro.Application.PendingExpenseServices.GetPendingExpenseEmail.RequestAndHandler;
using CobraBotPro.Application.PendingExpenseServices.GetPendingExpenses.Models;
using CobraBotPro.Application.PendingExpenseServices.GetPendingExpenses.RequestAndHandler;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CobraBotPro.API.PendingExpenseController;

[Route("api/pending-expenses")]
[ApiController]
[Authorize]
public class PendingExpenseController(IMediator mediator) : ControllerBase
{
    [HttpGet]
    public async Task<IEnumerable<GetPendingExpensesResponse>> GetPending()
        => await mediator.Send(new GetPendingExpensesRequest());

    [HttpGet("{id}/email")]
    [ProducesResponseType<GetPendingExpenseEmailResponse>(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetEmail(int id)
    {
        var result = await mediator.Send(new GetPendingExpenseEmailRequest { PendingExpenseId = id });

        if (result.IsFailure)
            return result.GetErrorResponse();

        return Ok(result.Data);
    }

    [HttpPost("{id}/confirm")]
    public async Task<IActionResult> Confirm(int id, [FromBody] ConfirmPendingExpenseDto dto)
    {
        var result = await mediator.Send(new ConfirmPendingExpenseRequest
        {
            PendingExpenseId = id,
            CategoryId = dto.CategoryId,
            TagIds = dto.TagIds ?? [],
            Amount = dto.Amount,
            Description = dto.Description,
            Date = dto.Date,
            Detail = dto.Detail,
            PaymentMethodId = dto.PaymentMethodId,
        });

        if (result.IsFailure)
            return result.GetErrorResponse();

        return NoContent();
    }

    [HttpPost("{id}/discard")]
    public async Task<IActionResult> Discard(int id)
    {
        var result = await mediator.Send(new DiscardPendingExpenseRequest { PendingExpenseId = id });

        if (result.IsFailure)
            return result.GetErrorResponse();

        return NoContent();
    }
}
