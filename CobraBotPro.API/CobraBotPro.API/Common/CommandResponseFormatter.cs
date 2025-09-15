using CobraBotPro.Application.Common;
using CobraBotPro.Application.Enums;
using Microsoft.AspNetCore.Mvc;

namespace CobraBotPro.API.Common;

public static class CommandResponseFormatter
{
    public static IActionResult GetErrorResponse<T>(this CommandResponse<T> commandResponse)
    {
        return commandResponse.ErrorType switch
        {
            ErrorType.NotFound => new NotFoundObjectResult(commandResponse.ErrorMessage),
            ErrorType.BadRequest => new BadRequestObjectResult(commandResponse.ErrorMessage),
            _ => new ObjectResult("An unexpected error occurred.") { StatusCode = 500 },
        };
    }
}
