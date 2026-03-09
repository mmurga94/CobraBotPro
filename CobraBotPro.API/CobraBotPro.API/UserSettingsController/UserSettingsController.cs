using CobraBotPro.Application.UserSettingsServices.GetUserSettings.Models;
using CobraBotPro.Application.UserSettingsServices.GetUserSettings.RequestAndHandler;
using CobraBotPro.Application.UserSettingsServices.UpdateUserSettings.RequestAndHandler;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CobraBotPro.API.UserSettingsController;

[Route("api/usersettings")]
[ApiController]
[Authorize]
public class UserSettingsController(IMediator mediator) : ControllerBase
{
    [HttpGet]
    public async Task<GetUserSettingsResponse> GetUserSettings()
    {
        return await mediator.Send(new GetUserSettingsRequest());
    }

    [HttpPut]
    public async Task<IActionResult> UpdateUserSettings([FromBody] UpdateUserSettingsDto dto)
    {
        await mediator.Send(new UpdateUserSettingsRequest { LocalCurrency = dto.LocalCurrency });
        return NoContent();
    }
}

public record UpdateUserSettingsDto(string LocalCurrency);
