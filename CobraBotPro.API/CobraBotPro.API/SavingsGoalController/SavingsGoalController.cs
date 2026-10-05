using CobraBotPro.API.Common;
using CobraBotPro.API.SavingsGoalController.Dtos;
using CobraBotPro.Application.Common;
using CobraBotPro.Application.SavingsGoalServices.CreateSavingsGoal.Models;
using CobraBotPro.Application.SavingsGoalServices.CreateSavingsGoal.RequestAndHandler;
using CobraBotPro.Application.SavingsGoalServices.DeleteSavingsGoal.RequestAndHandler;
using CobraBotPro.Application.SavingsGoalServices.GetSavingsGoals.Models;
using CobraBotPro.Application.SavingsGoalServices.GetSavingsGoals.RequestAndHandler;
using CobraBotPro.Application.SavingsGoalServices.UpdateSavingsGoal.RequestAndHandler;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CobraBotPro.API.SavingsGoalController;

[Route("api/savings-goals")]
[ApiController]
[Authorize]
public class SavingsGoalController(IMediator mediator) : ControllerBase
{
    [HttpGet]
    public async Task<IEnumerable<GetSavingsGoalsResponse>> GetSavingsGoals()
    {
        return await mediator.Send(new GetSavingsGoalsRequest());
    }

    [HttpPost]
    public async Task<IActionResult> CreateSavingsGoal([FromBody] SaveSavingsGoalDto dto)
    {
        CommandResponse<CreateSavingsGoalResponse> result = await mediator.Send(new CreateSavingsGoalRequest
        {
            Name = dto.Name,
            TargetAmount = dto.TargetAmount,
            SavedAmount = dto.SavedAmount,
            TargetDate = dto.TargetDate,
        });

        if (result.IsFailure)
            return result.GetErrorResponse();

        return Created();
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> UpdateSavingsGoal(int id, [FromBody] SaveSavingsGoalDto dto)
    {
        CommandResponse<Unit> result = await mediator.Send(new UpdateSavingsGoalRequest
        {
            SavingsGoalId = id,
            Name = dto.Name,
            TargetAmount = dto.TargetAmount,
            SavedAmount = dto.SavedAmount,
            TargetDate = dto.TargetDate,
        });

        if (result.IsFailure)
            return result.GetErrorResponse();

        return NoContent();
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteSavingsGoal(int id)
    {
        CommandResponse<Unit> result = await mediator.Send(new DeleteSavingsGoalRequest { SavingsGoalId = id });

        if (result.IsFailure)
            return result.GetErrorResponse();

        return NoContent();
    }
}
