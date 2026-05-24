using CobraBotPro.Application.AccountServices.DeleteAccount.RequestAndHandler;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CobraBotPro.API.AccountController;

[Route("api/account")]
[ApiController]
[Authorize]
public class AccountController(IMediator mediator) : ControllerBase
{
    [HttpDelete]
    public async Task<IActionResult> DeleteAccount()
    {
        await mediator.Send(new DeleteAccountRequest());
        return NoContent();
    }
}
