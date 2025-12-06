using CobraBotPro.API.AccountsReceivableController.Dtos;
using CobraBotPro.API.Common;
using CobraBotPro.Application.AccountsReceivableServices.CreateAccountsReceivable.RequestAndHandler;
using CobraBotPro.Application.AccountsReceivableServices.GetAccountsReceivableByDebtor.Models;
using CobraBotPro.Application.AccountsReceivableServices.GetAccountsReceivableByDebtor.RequestAndHandler;
using CobraBotPro.Application.AccountsReceivableServices.GetAccountsReceivableByUser.Models;
using CobraBotPro.Application.AccountsReceivableServices.GetAccountsReceivableByUser.RequestAndHandler;
using CobraBotPro.Application.AccountsReceivableServices.UpdateAccountsReceivable.RequestAndHandler;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CobraBotPro.API.AccountsReceivableController;

[Route("api/accounts-receivable")]
[ApiController]
[Authorize]
public class AccountsReceivableController(IMediator mediator)
    : ControllerBase
{
    [HttpGet]
    public async Task<IEnumerable<GetAccountsReceivableByUserResponse>> GetByUserId(
        [FromQuery] DateOnly? dueDate,
        [FromQuery] bool? paid,
        [FromQuery] List<int>? debtorIds)
    {
        return await mediator.Send(new GetAccountsReceivableByUserRequest(dueDate, paid, debtorIds));
    }

    [HttpGet("debtor/{debtorId}")]
    public async Task<IEnumerable<GetAccountsReceivableByDebtorResponse>> GetByDebtorId(
        int debtorId, 
        [FromQuery] DateOnly? dueDate,
        bool? paid)
    {
        return await mediator.Send(new GetAccountsReceivableByDebtorRequest
        {
            DebtorId = debtorId,
            DueDate = dueDate,
            Paid = paid
        });
    }

    [HttpPost]
    public async Task<IActionResult> Post([FromBody] CreateAccountsReceivableDto accountsReceivable)
    {
        var result = await mediator.Send(new CreateAccountsReceivableRequest
        {
            DebtorId = accountsReceivable.DebtorId,
            Description = accountsReceivable.Description,
            Amount = accountsReceivable.Amount,
            DueDate = accountsReceivable.DueDate
        });

        if (result.IsFailure)
        {
            return BadRequest(result.ErrorMessage);
        }

        return NoContent();
    }

    [HttpPut]
    public async Task<IActionResult> Put([FromBody] UpdateAccountsReceivableDto accountsReceivable)
    {
        var request = new UpdateAccountsReceivableRequest
        {
            Id = accountsReceivable.Id,
            Description = accountsReceivable.Description,
            Amount = accountsReceivable.Amount,
            DueDate = accountsReceivable.DueDate
        };

        var result = await mediator.Send(request);

        if (result.IsFailure)
        {
            return result.GetErrorResponse();
        }

        return NoContent();
    }
}