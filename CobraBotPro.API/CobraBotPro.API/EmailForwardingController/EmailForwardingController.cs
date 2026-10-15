using CobraBotPro.Application.EmailForwardingServices.GetEmailForwarding.Models;
using CobraBotPro.Application.EmailForwardingServices.GetEmailForwarding.RequestAndHandler;
using CobraBotPro.Application.EmailForwardingServices.RecordForwardingConfirmationOpened.RequestAndHandler;
using CobraBotPro.Application.EmailForwardingServices.RegenerateEmailForwardingAddress.RequestAndHandler;
using CobraBotPro.Application.EmailForwardingServices.SendSetupSteps.RequestAndHandler;
using System.Security.Claims;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace CobraBotPro.API.EmailForwardingController;

[Route("api/email-forwarding")]
[ApiController]
[Authorize]
public class EmailForwardingController(IMediator mediator) : ControllerBase
{
    [HttpGet]
    public async Task<EmailForwardingResponse> Get()
        => await mediator.Send(new GetEmailForwardingRequest());

    [HttpPost("regenerate")]
    public async Task<EmailForwardingResponse> Regenerate()
        => await mediator.Send(new RegenerateEmailForwardingAddressRequest());

    [HttpPost("confirmation-opened")]
    public async Task<EmailForwardingResponse> ConfirmationOpened()
        => await mediator.Send(new RecordForwardingConfirmationOpenedRequest());

    /// <summary>Manda los pasos al correo del login, el del token de Supabase.</summary>
    [HttpPost("setup-steps")]
    [EnableRateLimiting("setup-steps")]
    public async Task<IActionResult> SendSetupSteps()
    {
        var email = User.FindFirst(ClaimTypes.Email)?.Value ?? User.FindFirst("email")?.Value;
        if (string.IsNullOrWhiteSpace(email))
            return BadRequest(new { error = "Tu cuenta no tiene correo." });

        await mediator.Send(new SendSetupStepsRequest { To = email });
        return NoContent();
    }
}
