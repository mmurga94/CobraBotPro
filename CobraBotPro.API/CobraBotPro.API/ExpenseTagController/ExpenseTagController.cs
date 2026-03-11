using CobraBotPro.API.Common;
using CobraBotPro.API.ExpenseTagController.Dtos;
using CobraBotPro.Application.Common;
using CobraBotPro.Application.ExpenseServices.CreateExpenseTag.Models;
using CobraBotPro.Application.ExpenseServices.CreateExpenseTag.RequestAndHandler;
using CobraBotPro.Application.ExpenseServices.DeleteExpenseTag.RequestAndHandler;
using CobraBotPro.Application.ExpenseServices.GetExpenseTags.Models;
using CobraBotPro.Application.ExpenseServices.GetExpenseTags.RequestAndHandler;
using CobraBotPro.Application.ExpenseServices.UpdateExpenseTag.RequestAndHandler;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CobraBotPro.API.ExpenseTagController;

[Route("api/expense-tags")]
[ApiController]
[Authorize]
public class ExpenseTagController(IMediator mediator) : ControllerBase
{
    [HttpGet]
    public async Task<IEnumerable<GetExpenseTagsResponse>> GetTags()
    {
        return await mediator.Send(new GetExpenseTagsRequest());
    }

    [HttpPost]
    public async Task<IActionResult> CreateTag([FromBody] CreateExpenseTagDto dto)
    {
        CreateExpenseTagRequest request = new()
        {
            Name = dto.Name,
            Color = dto.Color,
        };

        CommandResponse<CreateExpenseTagResponse> result = await mediator.Send(request);

        if (result.IsFailure)
            return result.GetErrorResponse();

        return Created();
    }

    [HttpPut]
    public async Task<IActionResult> UpdateTag([FromBody] UpdateExpenseTagDto dto)
    {
        UpdateExpenseTagRequest request = new()
        {
            Id = dto.Id,
            Name = dto.Name,
            Color = dto.Color,
        };

        CommandResponse<Unit> result = await mediator.Send(request);

        if (result.IsFailure)
            return result.GetErrorResponse();

        return NoContent();
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteTag(int id)
    {
        CommandResponse<Unit> result = await mediator.Send(new DeleteExpenseTagRequest { TagId = id });

        if (result.IsFailure)
            return result.GetErrorResponse();

        return NoContent();
    }
}
