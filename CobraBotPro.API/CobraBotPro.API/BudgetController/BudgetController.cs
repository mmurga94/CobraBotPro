using CobraBotPro.API.BudgetController.Dtos;
using CobraBotPro.API.Common;
using CobraBotPro.Application.BudgetServices.CreateBudget.Models;
using CobraBotPro.Application.BudgetServices.CreateBudget.RequestAndHandler;
using CobraBotPro.Application.BudgetServices.DeleteBudget.RequestAndHandler;
using CobraBotPro.Application.BudgetServices.GetBudgets.Models;
using CobraBotPro.Application.BudgetServices.GetBudgets.RequestAndHandler;
using CobraBotPro.Application.BudgetServices.UpdateBudget.RequestAndHandler;
using CobraBotPro.Application.Common;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CobraBotPro.API.BudgetController;

[Route("api/budgets")]
[ApiController]
[Authorize]
public class BudgetController(IMediator mediator) : ControllerBase
{
    [HttpGet]
    public async Task<IEnumerable<GetBudgetsResponse>> GetBudgets()
    {
        return await mediator.Send(new GetBudgetsRequest());
    }

    [HttpPost]
    public async Task<IActionResult> CreateBudget([FromBody] CreateBudgetDto dto)
    {
        CreateBudgetRequest request = new()
        {
            CategoryId = dto.CategoryId,
            SuperCategoryId = dto.SuperCategoryId,
            Amount = dto.Amount,
        };

        CommandResponse<CreateBudgetResponse> result = await mediator.Send(request);

        if (result.IsFailure)
            return result.GetErrorResponse();

        return Created((string?)null, result.Data);
    }

    [HttpPut]
    public async Task<IActionResult> UpdateBudget([FromBody] UpdateBudgetDto dto)
    {
        UpdateBudgetRequest request = new()
        {
            Id = dto.Id,
            Amount = dto.Amount,
        };

        CommandResponse<Unit> result = await mediator.Send(request);

        if (result.IsFailure)
            return result.GetErrorResponse();

        return NoContent();
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteBudget(int id)
    {
        CommandResponse<Unit> result = await mediator.Send(new DeleteBudgetRequest { BudgetId = id });

        if (result.IsFailure)
            return result.GetErrorResponse();

        return NoContent();
    }
}
