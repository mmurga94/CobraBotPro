using CobraBotPro.API.Common;
using CobraBotPro.API.ExpenseTemplateController.Dtos;
using CobraBotPro.Application.Common;
using CobraBotPro.Application.ExpenseServices.CreateExpenseTemplate.Models;
using CobraBotPro.Application.ExpenseServices.CreateExpenseTemplate.RequestAndHandler;
using CobraBotPro.Application.ExpenseServices.DeleteExpenseTemplate.RequestAndHandler;
using CobraBotPro.Application.ExpenseServices.GetExpenseTemplates.Models;
using CobraBotPro.Application.ExpenseServices.GetExpenseTemplates.RequestAndHandler;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CobraBotPro.API.ExpenseTemplateController;

[Route("api/expense-templates")]
[ApiController]
[Authorize]
public class ExpenseTemplateController(IMediator mediator) : ControllerBase
{
    [HttpGet]
    public async Task<IEnumerable<GetExpenseTemplatesResponse>> GetTemplates()
    {
        return await mediator.Send(new GetExpenseTemplatesRequest());
    }

    [HttpPost]
    public async Task<IActionResult> CreateTemplate([FromBody] CreateExpenseTemplateDto dto)
    {
        CreateExpenseTemplateRequest request = new()
        {
            Description = dto.Description,
            CategoryId = dto.CategoryId,
            PaymentMethodId = dto.PaymentMethodId,
        };

        CommandResponse<CreateExpenseTemplateResponse> result = await mediator.Send(request);

        if (result.IsFailure)
            return result.GetErrorResponse();

        return Created();
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteTemplate(int id)
    {
        CommandResponse<Unit> result = await mediator.Send(new DeleteExpenseTemplateRequest { TemplateId = id });

        if (result.IsFailure)
            return result.GetErrorResponse();

        return NoContent();
    }
}
