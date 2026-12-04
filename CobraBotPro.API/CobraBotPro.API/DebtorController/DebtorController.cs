using CobraBotPro.API.Common;
using CobraBotPro.API.DebtorController.Dto;
using CobraBotPro.Application.Common;
using CobraBotPro.Application.DebtorServices.CreateDebtor.Models;
using CobraBotPro.Application.DebtorServices.CreateDebtor.RequestAndHandler;
using CobraBotPro.Application.DebtorServices.DeleteDebtor.RequestAndHandler;
using CobraBotPro.Application.DebtorServices.GetDebtorsByUser.Models;
using CobraBotPro.Application.DebtorServices.GetDebtorsByUser.RequestAndHandler;
using CobraBotPro.Application.DebtorServices.GetWhatsAppMessage.Models;
using CobraBotPro.Application.DebtorServices.GetWhatsAppMessage.RequestAndHandler;
using CobraBotPro.Application.DebtorServices.UpdateDebtor.RequestAndHandler;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CobraBotPro.API.DebtorController;

[Route("api/debtors")]
[ApiController]
[Authorize]
public class DebtorController(IMediator mediator)
    : ControllerBase
{
    [HttpGet]
    public async Task<IEnumerable<GetDebtorsByUserResponse>> GetByUserId([FromQuery] DateOnly? dueDate)
    {
        return await mediator.Send(new GetDebtorsByUserRequest(dueDate));
    }

    [HttpPost]
    public async Task<IActionResult> Post([FromBody] CreateDebtorDto debtor)
    {
        CreateDebtorRequest request = new()
        {
            Name = debtor.Name,
            Phone = debtor.Phone
        };

        CommandResponse<CreateDebtorResponse> result = await mediator.Send(request);

        if (result.IsFailure)
        {
            return result.GetErrorResponse();
        }

        return Created();
    }

    [HttpPut]
    public async Task<IActionResult> Put([FromBody] UpdateDebtorDto debtor)
    {
        UpdateDebtorRequest request = new()
        {
            Id = debtor.Id,
            Name = debtor.Name,
            Phone = debtor.Phone
        };

        CommandResponse<Unit> result = await mediator.Send(request);

        if (result.IsFailure)
        {
            return result.GetErrorResponse();
        }

        return NoContent();
    }

    [HttpDelete]
    public async Task<IActionResult> Delete([FromQuery] int debtorId)
    {
        CommandResponse<Unit> result = await mediator.Send(new DeleteDebtorRequest
        {
            DebtorId = debtorId
        });

        if (result.IsFailure)
        {
            return result.GetErrorResponse();
        }

        return NoContent();
    }

    [HttpGet("{debtorId}/whatsapp-message")]
    public async Task<ActionResult<GetWhatsAppMessageResponse>> GetWhatsAppMessage(
        int debtorId,
        [FromQuery] DateOnly? dueDate,
        // La web no lo manda y queda la firma de siempre; la app mobile manda false.
        [FromQuery] bool signature = true)
    {
        GetWhatsAppMessageRequest request = new()
        {
            DebtorId = debtorId,
            DueDate = dueDate,
            IncludeSignature = signature
        };

        GetWhatsAppMessageResponse result = await mediator.Send(request);

        return Ok(result);
    }
}