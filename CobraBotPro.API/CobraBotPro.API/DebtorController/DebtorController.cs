using CobraBotPro.API.DebtorController.Dto;
using CobraBotPro.Application.DebtorServices.CreateDebtor.RequestAndHandler;
using CobraBotPro.Application.DebtorServices.GetDebtorsByUser.Models;
using CobraBotPro.Application.DebtorServices.GetDebtorsByUser.RequestAndHandler;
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
    public async Task<IEnumerable<GetDebtorsByUserResponse>> GetByUserId()
    {
        return await mediator.Send(new GetDebtorsByUserRequest());
    }

    [HttpPost]
    public async Task<IActionResult> Post([FromBody] CreateDebtorDto debtor)
    {
        var result = await mediator.Send(new CreateDebtorRequest
        {
            Name = debtor.Name
        });

        if (result.IsFailure)
        {
            return BadRequest(result.ErrorMessage);
        }

        return NoContent();
    }
}