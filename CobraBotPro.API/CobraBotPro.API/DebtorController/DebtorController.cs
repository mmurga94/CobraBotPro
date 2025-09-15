using CobraBotPro.API.Common;
using CobraBotPro.API.DebtorController.Dto;
using CobraBotPro.Application.Common;
using CobraBotPro.Application.DebtorServices.CreateDebtor.Models;
using CobraBotPro.Application.DebtorServices.CreateDebtor.RequestAndHandler;
using CobraBotPro.Application.DebtorServices.GetDebtorsByUser.Models;
using CobraBotPro.Application.DebtorServices.GetDebtorsByUser.RequestAndHandler;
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
    public async Task<IEnumerable<GetDebtorsByUserResponse>> GetByUserId()
    {
        return await mediator.Send(new GetDebtorsByUserRequest());
    }

    [HttpPost]
    public async Task<IActionResult> Post([FromBody] CreateDebtorDto debtor)
    {
        CreateDebtorRequest request = new() { Name = debtor.Name };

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
            Name = debtor.Name
        };

        CommandResponse<Unit> result = await mediator.Send(request);

        if (result.IsFailure)
        {
            return result.GetErrorResponse();
        }

        return NoContent();
    }
}