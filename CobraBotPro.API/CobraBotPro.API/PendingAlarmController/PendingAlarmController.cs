using CobraBotPro.API.Common;
using CobraBotPro.Application.PendingAlarmServices.GetPendingAlarm.Models;
using CobraBotPro.Application.PendingAlarmServices.GetPendingAlarm.RequestAndHandler;
using CobraBotPro.Application.PendingAlarmServices.ReportPendingAlarmSkipped.RequestAndHandler;
using CobraBotPro.Application.PendingAlarmServices.TurnOffPendingAlarm.RequestAndHandler;
using CobraBotPro.Application.PendingAlarmServices.UpdatePendingAlarm.RequestAndHandler;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CobraBotPro.API.PendingAlarmController;

/// <summary>
/// La alarma de consumos pendientes (Configuración de la app mobile): desde una hora, si hay consumos sin revisar,
/// suena cada 10 minutos hasta la medianoche o hasta "Apagar por hoy".
/// </summary>
[Route("api/pending-alarm")]
[ApiController]
[Authorize]
public class PendingAlarmController(IMediator mediator) : ControllerBase
{
    [HttpGet]
    public async Task<GetPendingAlarmResponse> Get()
        => await mediator.Send(new GetPendingAlarmRequest());

    [HttpPut]
    public async Task<IActionResult> Update([FromBody] UpdatePendingAlarmDto dto)
    {
        var result = await mediator.Send(new UpdatePendingAlarmRequest
        {
            Enabled = dto.Enabled,
            Time = dto.Time,
            TimeZone = dto.TimeZone,
        });

        return result.IsFailure ? result.GetErrorResponse() : NoContent();
    }

    [HttpPost("off-today")]
    public async Task<IActionResult> TurnOffToday()
    {
        await mediator.Send(new TurnOffPendingAlarmTodayRequest());
        return NoContent();
    }

    /// <summary>
    /// "Apagar por hoy" desde la alarma de Android, sin abrir la app y sin sesión: el token que trajo la alarma dice
    /// de quién es y de qué día.
    /// </summary>
    [HttpPost("off-today/by-token")]
    [AllowAnonymous]
    public async Task<IActionResult> TurnOffTodayByToken([FromBody] TurnOffPendingAlarmByTokenDto dto)
    {
        var result = await mediator.Send(new TurnOffPendingAlarmTodayRequest { Token = dto.Token });
        return result.IsFailure ? result.GetErrorResponse() : NoContent();
    }

    [HttpPut("skipped-today")]
    public async Task<IActionResult> ReportSkippedToday([FromBody] ReportPendingAlarmSkippedDto dto)
    {
        await mediator.Send(new ReportPendingAlarmSkippedRequest { Skipped = dto.Skipped });
        return NoContent();
    }
}

public record UpdatePendingAlarmDto(bool Enabled, string Time, string TimeZone);

public record TurnOffPendingAlarmByTokenDto(string Token);

public record ReportPendingAlarmSkippedDto(bool Skipped);
