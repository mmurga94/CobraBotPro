using CobraBotPro.API.Common;
using CobraBotPro.Application.Common;
using CobraBotPro.Application.SplitTemplateServices.Common;
using CobraBotPro.Application.SplitTemplateServices.CreateSplitTemplate;
using CobraBotPro.Application.SplitTemplateServices.DeleteSplitTemplate;
using CobraBotPro.Application.SplitTemplateServices.GetSplitTemplates;
using CobraBotPro.Application.SplitTemplateServices.UpdateSplitTemplate;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CobraBotPro.API.SplitTemplateController;

/// <summary>
/// Plantillas de reparto de "Me deben": cómo se divide un consumo entre el usuario (su gasto) y los que le deben.
/// Las usa la app mobile al anotar un consumo del correo como "Me lo deben".
/// </summary>
[Route("api/split-templates")]
[ApiController]
[Authorize]
public class SplitTemplateController(IMediator mediator) : ControllerBase
{
    [HttpGet]
    public async Task<IEnumerable<SplitTemplateResponse>> GetTemplates()
    {
        return await mediator.Send(new GetSplitTemplatesRequest());
    }

    [HttpPost]
    public async Task<IActionResult> CreateTemplate([FromBody] SplitTemplateInput input)
    {
        CommandResponse<int> result = await mediator.Send(new CreateSplitTemplateRequest(input));

        if (result.IsFailure)
            return result.GetErrorResponse();

        return Created($"api/split-templates/{result.Data}", new { id = result.Data });
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> UpdateTemplate(int id, [FromBody] SplitTemplateInput input)
    {
        CommandResponse<Unit> result = await mediator.Send(new UpdateSplitTemplateRequest(id, input));

        if (result.IsFailure)
            return result.GetErrorResponse();

        return NoContent();
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteTemplate(int id)
    {
        await mediator.Send(new DeleteSplitTemplateRequest(id));
        return NoContent();
    }
}
