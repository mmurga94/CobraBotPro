using CobraBotPro.API.Common;
using CobraBotPro.Application.OutlookServices.CompleteOutlookConnection.RequestAndHandler;
using CobraBotPro.Application.OutlookServices.DisconnectOutlook.RequestAndHandler;
using CobraBotPro.Application.OutlookServices.GetOutlookConnectionStatus.Models;
using CobraBotPro.Application.OutlookServices.GetOutlookConnectionStatus.RequestAndHandler;
using CobraBotPro.Application.OutlookServices.StartOutlookConnection.Models;
using CobraBotPro.Application.OutlookServices.StartOutlookConnection.RequestAndHandler;
using CobraBotPro.Application.OutlookServices.SyncOutlookInbox.RequestAndHandler;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CobraBotPro.API.OutlookController;

[Route("api/outlook")]
[ApiController]
[Authorize]
public class OutlookController(IMediator mediator, IConfiguration configuration, ILogger<OutlookController> logger) : ControllerBase
{
    [HttpGet("status")]
    public async Task<OutlookConnectionStatusResponse> GetStatus()
        => await mediator.Send(new GetOutlookConnectionStatusRequest());

    [HttpPost("connect/start")]
    public async Task<StartOutlookConnectionResponse> StartConnection()
        => await mediator.Send(new StartOutlookConnectionRequest());

    // Microsoft redirige aquí sin el JWT de la app: el usuario viaja firmado dentro del state.
    [AllowAnonymous]
    [HttpGet("connect/callback")]
    public async Task<IActionResult> Callback([FromQuery] string? code, [FromQuery] string? state, [FromQuery] string? error)
    {
        var deepLink = configuration["Microsoft:MobileDeepLink"] ?? "misgastosdiariosmobile://outlook-connected";

        // error=access_denied si el usuario canceló, o si su organización no deja conectar apps de terceros.
        if (!string.IsNullOrEmpty(error) || string.IsNullOrEmpty(code) || string.IsNullOrEmpty(state))
            return Redirect($"{deepLink}?ok=false");

        try
        {
            var result = await mediator.Send(new CompleteOutlookConnectionRequest { Code = code, State = state });
            return Redirect(result.IsSuccess ? $"{deepLink}?ok=true" : $"{deepLink}?ok=false");
        }
        catch (Exception ex)
        {
            // Esto lo ve el navegador en el que el usuario dio el permiso: sin el redirect se queda en una página
            // de error en vez de volver a la app.
            logger.LogError(ex, "No se pudo completar la conexión con Outlook.");
            return Redirect($"{deepLink}?ok=false");
        }
    }

    [HttpDelete("connect")]
    public async Task<IActionResult> Disconnect()
    {
        var result = await mediator.Send(new DisconnectOutlookRequest());

        if (result.IsFailure)
            return result.GetErrorResponse();

        return NoContent();
    }

    [HttpPost("sync")]
    public async Task<IActionResult> Sync()
    {
        var created = await mediator.Send(new SyncOutlookInboxRequest());
        return Ok(new { created });
    }
}
