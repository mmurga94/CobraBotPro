using CobraBotPro.Application.SubscriptionServices.GetSubscriptionStatus.RequestAndHandler;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CobraBotPro.API.SubscriptionController;

[Route("api/subscription")]
[ApiController]
[Authorize]
public class SubscriptionController(IMediator mediator) : ControllerBase
{
    [HttpGet("status")]
    public async Task<IActionResult> GetStatus()
    {
        var response = await mediator.Send(new GetSubscriptionStatusRequest());
        return Ok(response);
    }
}
