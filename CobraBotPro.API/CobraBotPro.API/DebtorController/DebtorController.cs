using CobraBotPro.API.DebtorController.Dto;
using CobraBotPro.Application.DebtorServices.CreateDebtor.RequestAndHandler;
using CobraBotPro.Application.DebtorServices.GetDebtorsByUser.Models;
using CobraBotPro.Application.DebtorServices.GetDebtorsByUser.RequestAndHandler;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Infrastructure;
using MediatR;
using Microsoft.AspNetCore.Mvc;

namespace CobraBotPro.API.DebtorController;

[Route("api/debtors")]
[ApiController]
public class DebtorController(IMediator mediator)
    : ControllerBase
{
    [HttpGet("user/{userId}")]
    public async Task<IEnumerable<GetDebtorsByUserResponse>> GetByUserId(int userId)
    {
        return await mediator.Send(new GetDebtorsByUserRequest
        {
            UserId = userId
        });
    }

    [HttpPost]
    public async Task<IActionResult> Post([FromBody] CreateDebtorDto debtor)
    {
        await mediator.Send(new CreateDebtorRequest
        {
            FirstName = debtor.FirstName,
            LastName = debtor.LastName,
            UserId = debtor.UserId
        });

        return NoContent();
    }
}