using CobraBotPro.API.Common;
using CobraBotPro.API.ExpenseCategoryController.Dtos;
using CobraBotPro.Application.Common;
using CobraBotPro.Application.ExpenseServices.CreateExpenseCategory.Models;
using CobraBotPro.Application.ExpenseServices.CreateExpenseCategory.RequestAndHandler;
using CobraBotPro.Application.ExpenseServices.DeleteExpenseCategory.RequestAndHandler;
using CobraBotPro.Application.ExpenseServices.GetExpenseCategories.Models;
using CobraBotPro.Application.ExpenseServices.GetExpenseCategories.RequestAndHandler;
using CobraBotPro.Application.ExpenseServices.UpdateExpenseCategory.RequestAndHandler;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CobraBotPro.API.ExpenseCategoryController;

[Route("api/expense-categories")]
[ApiController]
[Authorize]
public class ExpenseCategoryController(IMediator mediator) : ControllerBase
{
    [HttpGet]
    public async Task<IEnumerable<GetExpenseCategoriesResponse>> GetCategories()
    {
        return await mediator.Send(new GetExpenseCategoriesRequest());
    }

    [HttpPost]
    public async Task<IActionResult> CreateCategory([FromBody] CreateExpenseCategoryDto dto)
    {
        CreateExpenseCategoryRequest request = new()
        {
            Name = dto.Name,
            SuperCategoryId = dto.SuperCategoryId,
            AvailableIcons = dto.AvailableIcons,
        };

        CommandResponse<CreateExpenseCategoryResponse> result = await mediator.Send(request);

        if (result.IsFailure)
            return result.GetErrorResponse();

        return Created((string?)null, result.Data);
    }

    [HttpPut]
    public async Task<IActionResult> UpdateCategory([FromBody] UpdateExpenseCategoryDto dto)
    {
        UpdateExpenseCategoryRequest request = new()
        {
            Id = dto.Id,
            Name = dto.Name,
            Color = dto.Color,
            Icon = dto.Icon,
            SuperCategoryId = dto.SuperCategoryId,
            UseAi = dto.UseAi,
            AvailableIcons = dto.AvailableIcons,
        };

        CommandResponse<Unit> result = await mediator.Send(request);

        if (result.IsFailure)
            return result.GetErrorResponse();

        return NoContent();
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteCategory(int id)
    {
        CommandResponse<Unit> result = await mediator.Send(new DeleteExpenseCategoryRequest { CategoryId = id });

        if (result.IsFailure)
            return result.GetErrorResponse();

        return NoContent();
    }
}
