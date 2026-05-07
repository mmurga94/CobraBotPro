using CobraBotPro.API.Common;
using CobraBotPro.API.ExpenseSuperCategoryController.Dtos;
using CobraBotPro.Application.Common;
using CobraBotPro.Application.ExpenseSuperCategoryServices.CreateExpenseSuperCategory.Models;
using CobraBotPro.Application.ExpenseSuperCategoryServices.CreateExpenseSuperCategory.RequestAndHandler;
using CobraBotPro.Application.ExpenseSuperCategoryServices.DeleteExpenseSuperCategory.RequestAndHandler;
using CobraBotPro.Application.ExpenseSuperCategoryServices.GetExpenseSuperCategories.Models;
using CobraBotPro.Application.ExpenseSuperCategoryServices.GetExpenseSuperCategories.RequestAndHandler;
using CobraBotPro.Application.ExpenseSuperCategoryServices.UpdateExpenseSuperCategory.RequestAndHandler;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CobraBotPro.API.ExpenseSuperCategoryController;

[Route("api/expense-super-categories")]
[ApiController]
[Authorize]
public class ExpenseSuperCategoryController(IMediator mediator) : ControllerBase
{
    [HttpGet]
    public async Task<IEnumerable<GetExpenseSuperCategoriesResponse>> GetSuperCategories()
    {
        return await mediator.Send(new GetExpenseSuperCategoriesRequest());
    }

    [HttpPost]
    public async Task<IActionResult> CreateSuperCategory([FromBody] CreateExpenseSuperCategoryDto dto)
    {
        CreateExpenseSuperCategoryRequest request = new()
        {
            Name = dto.Name,
            AvailableIcons = dto.AvailableIcons,
        };

        CommandResponse<CreateExpenseSuperCategoryResponse> result = await mediator.Send(request);

        if (result.IsFailure)
            return result.GetErrorResponse();

        return Created();
    }

    [HttpPut]
    public async Task<IActionResult> UpdateSuperCategory([FromBody] UpdateExpenseSuperCategoryDto dto)
    {
        UpdateExpenseSuperCategoryRequest request = new()
        {
            Id = dto.Id,
            Name = dto.Name,
            Color = dto.Color,
            Icon = dto.Icon,
            UseAi = dto.UseAi,
            AvailableIcons = dto.AvailableIcons,
        };

        CommandResponse<Unit> result = await mediator.Send(request);

        if (result.IsFailure)
            return result.GetErrorResponse();

        return NoContent();
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteSuperCategory(int id)
    {
        CommandResponse<Unit> result = await mediator.Send(new DeleteExpenseSuperCategoryRequest { SuperCategoryId = id });

        if (result.IsFailure)
            return result.GetErrorResponse();

        return NoContent();
    }
}
