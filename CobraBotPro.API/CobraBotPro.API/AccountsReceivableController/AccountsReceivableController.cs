using CobraBotPro.API.AccountsReceivableController.Dtos;
using CobraBotPro.Application.AccountsReceivableServices.CreateAccountsReceivable.RequestAndHandler;
using CobraBotPro.Application.AccountsReceivableServices.GetAccountsReceivableByDebtor.Models;
using CobraBotPro.Application.AccountsReceivableServices.GetAccountsReceivableByDebtor.RequestAndHandler;
using CobraBotPro.Application.AccountsReceivableServices.GetAccountsReceivableByUser.Models;
using CobraBotPro.Application.AccountsReceivableServices.GetAccountsReceivableByUser.RequestAndHandler;
using MediatR;
using Microsoft.AspNetCore.Mvc;

namespace CobraBotPro.API.AccountsReceivableController;

[Route("api/accounts-receivable")]
[ApiController]
public class AccountsReceivableController(IMediator mediator)
    : ControllerBase
{
    [HttpGet("user/{userId}")]
    public async Task<IEnumerable<GetAccountsReceivableByUserResponse>> GetByUserId(int userId)
    {
        return await mediator.Send(new GetAccountsReceivableByUserRequest
        {
            UserId = userId
        });
    }

    [HttpGet("debtor/{debtorId}")]
    public async Task<IEnumerable<GetAccountsReceivableByDebtorResponse>> GetByDebtorId(int debtorId)
    {
        return await mediator.Send(new GetAccountsReceivableByDebtorRequest
        {
            DebtorId = debtorId
        });
    }

    [HttpPost]
    public async Task<IActionResult> Post([FromBody] CreateAccountsReceivableDto accountsReceivable)
    {
        await mediator.Send(new CreateAccountsReceivableRequest
        {
            UserId = accountsReceivable.UserId,
            DebtorId = accountsReceivable.DebtorId,
            Description = accountsReceivable.Description,
            Amount = accountsReceivable.Amount,
            DueDate = accountsReceivable.DueDate
        });

        return NoContent();
    }
}