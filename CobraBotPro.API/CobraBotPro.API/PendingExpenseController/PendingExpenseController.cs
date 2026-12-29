using CobraBotPro.API.Common;
using CobraBotPro.API.PendingExpenseController.Dtos;
using CobraBotPro.Application.PendingExpenseServices.ConfirmPendingExpense.RequestAndHandler;
using CobraBotPro.Application.PendingExpenseServices.DiscardPendingExpense.RequestAndHandler;
using CobraBotPro.Application.PendingExpenseServices.GetPendingExpenseEmail.Models;
using CobraBotPro.Application.PendingExpenseServices.GetPendingExpenseEmail.RequestAndHandler;
using CobraBotPro.Application.PendingExpenseServices.GetPendingExpenses.Models;
using CobraBotPro.Application.PendingExpenseServices.GetPendingExpenses.RequestAndHandler;
using CobraBotPro.Application.PendingExpenseServices.ResolvePendingExpenseByToken.RequestAndHandler;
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

    /// <summary>
    /// "Guardar" desde la notificación de Android, sin abrir la app y sin sesión: el token que trajo dice de quién es y
    /// qué consumo.
    /// </summary>
    [HttpPost("confirm/by-token")]
    [AllowAnonymous]
    public Task<IActionResult> ConfirmByToken([FromBody] ResolvePendingExpenseByTokenDto dto)
        => ResolveByToken(dto, discard: false);

    /// <summary>"Descartar" desde la notificación, igual que <see cref="ConfirmByToken"/>.</summary>
    [HttpPost("discard/by-token")]
    [AllowAnonymous]
    public Task<IActionResult> DiscardByToken([FromBody] ResolvePendingExpenseByTokenDto dto)
        => ResolveByToken(dto, discard: true);

    private async Task<IActionResult> ResolveByToken(ResolvePendingExpenseByTokenDto dto, bool discard)
    {
        var result = await mediator.Send(new ResolvePendingExpenseByTokenRequest { Token = dto.Token, Discard = discard });
        return result.IsFailure ? result.GetErrorResponse() : NoContent();
    }
}
