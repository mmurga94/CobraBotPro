using CobraBotPro.Application.SubscriptionServices.CancelSubscription.RequestAndHandler;
using CobraBotPro.Application.SubscriptionServices.GetSubscriptionStatus.RequestAndHandler;
using CobraBotPro.Application.SubscriptionServices.ResumeSubscription.RequestAndHandler;
using CobraBotPro.Application.SubscriptionServices.SyncRevenueCatSubscription.RequestAndHandler;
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

    [HttpPost("cancel")]
    public async Task<IActionResult> Cancel()
    {
        var response = await mediator.Send(new CancelSubscriptionRequest());
        return Ok(response);
    }

    [HttpPost("resume")]
    public async Task<IActionResult> Resume()
    {
        var response = await mediator.Send(new ResumeSubscriptionRequest());
        return Ok(response);
    }

    [HttpPost("sync-revenuecat")]
    public async Task<IActionResult> SyncRevenueCat(CancellationToken cancellationToken)
    {
        var response = await mediator.Send(new SyncRevenueCatSubscriptionRequest(), cancellationToken);
        return Ok(response);
    }
}
