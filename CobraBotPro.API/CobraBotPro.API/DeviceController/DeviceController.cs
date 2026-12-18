using CobraBotPro.API.Common;
using CobraBotPro.API.DeviceController.Dtos;
using CobraBotPro.Application.DeviceServices.RegisterDevice.RequestAndHandler;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CobraBotPro.API.DeviceController;

[Route("api/devices")]
[ApiController]
[Authorize]
public class DeviceController(IMediator mediator) : ControllerBase
{
    [HttpPost]
    public async Task<IActionResult> Register([FromBody] RegisterDeviceDto dto)
    {
        var result = await mediator.Send(new RegisterDeviceRequest
        {
            Token = dto.Token,
            Platform = dto.Platform,
            HasOwnAlarm = dto.HasOwnAlarm,
        });

        if (result.IsFailure)
            return result.GetErrorResponse();

        return NoContent();
    }
}
