using CobraBotPro.API.Common;
using CobraBotPro.Application.GmailServices.CompleteGmailConnection.RequestAndHandler;
using CobraBotPro.Application.GmailServices.DisconnectGmail.RequestAndHandler;
using CobraBotPro.Application.GmailServices.GetGmailConnectionStatus.Models;
using CobraBotPro.Application.GmailServices.GetGmailConnectionStatus.RequestAndHandler;
using CobraBotPro.Application.GmailServices.StartGmailConnection.Models;
using CobraBotPro.Application.GmailServices.StartGmailConnection.RequestAndHandler;
using CobraBotPro.Application.GmailServices.SyncGmailInbox.RequestAndHandler;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CobraBotPro.API.GmailController;

[Route("api/gmail")]
[ApiController]
[Authorize]
public class GmailController(IMediator mediator, IConfiguration configuration) : ControllerBase
{
    [HttpGet("status")]
    public async Task<GmailConnectionStatusResponse> GetStatus()
        => await mediator.Send(new GetGmailConnectionStatusRequest());

    [HttpPost("connect/start")]
    public async Task<StartGmailConnectionResponse> StartConnection()
        => await mediator.Send(new StartGmailConnectionRequest());

    // Google redirige aquí sin el JWT de la app: el usuario viaja firmado dentro del state.
    [AllowAnonymous]
    [HttpGet("connect/callback")]
    public async Task<IActionResult> Callback([FromQuery] string? code, [FromQuery] string? state, [FromQuery] string? error)
    {
        var deepLink = configuration["MobileDeepLink"] ?? "misgastosdiariosmobile://gmail-connected";

        if (!string.IsNullOrEmpty(error) || string.IsNullOrEmpty(code) || string.IsNullOrEmpty(state))
            return Redirect($"{deepLink}?ok=false");

        var result = await mediator.Send(new CompleteGmailConnectionRequest { Code = code, State = state });

        return Redirect(result.IsSuccess ? $"{deepLink}?ok=true" : $"{deepLink}?ok=false");
    }

    [HttpDelete("connect")]
    public async Task<IActionResult> Disconnect()
    {
        var result = await mediator.Send(new DisconnectGmailRequest());

        if (result.IsFailure)
            return result.GetErrorResponse();

        return NoContent();
    }

    [HttpPost("sync")]
    public async Task<IActionResult> Sync()
    {
        var created = await mediator.Send(new SyncGmailInboxRequest());
        return Ok(new { created });
    }
}
