using CobraBotPro.API.SavingsController.Dtos;
using CobraBotPro.Application.SavingsServices.GetSavings.Models;
using CobraBotPro.Application.SavingsServices.GetSavings.RequestAndHandler;
using CobraBotPro.Application.SavingsServices.SetInitialSavings.RequestAndHandler;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CobraBotPro.API.SavingsController;

[Route("api/savings")]
[ApiController]
[Authorize]
public class SavingsController(IMediator mediator) : ControllerBase
{
    [HttpGet]
    public async Task<GetSavingsResponse> GetSavings()
    {
        return await mediator.Send(new GetSavingsRequest());
    }

    [HttpPut("initial")]
    public async Task<IActionResult> SetInitialSavings([FromBody] SetInitialSavingsDto dto)
    {
        await mediator.Send(new SetInitialSavingsRequest { Amount = dto.Amount, StartDate = dto.StartDate });
        return NoContent();
    }
}
