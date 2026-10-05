using CobraBotPro.API.Common;
using CobraBotPro.API.IncomeController.Dtos;
using CobraBotPro.Application.Common;
using CobraBotPro.Application.IncomeServices.CreateIncome.Models;
using CobraBotPro.Application.IncomeServices.CreateIncome.RequestAndHandler;
using CobraBotPro.Application.IncomeServices.DeleteIncome.RequestAndHandler;
using CobraBotPro.Application.IncomeServices.GetIncomes.Models;
using CobraBotPro.Application.IncomeServices.GetIncomes.RequestAndHandler;
using CobraBotPro.Application.IncomeServices.UpdateIncome.RequestAndHandler;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CobraBotPro.API.IncomeController;

[Route("api/incomes")]
[ApiController]
[Authorize]
public class IncomeController(IMediator mediator) : ControllerBase
{
    [HttpGet]
    public async Task<IEnumerable<GetIncomesResponse>> GetIncomes([FromQuery] DateTime? startDate, [FromQuery] DateTime? endDate)
    {
        return await mediator.Send(new GetIncomesRequest { StartDate = startDate, EndDate = endDate });
    }

    [HttpPost]
    public async Task<IActionResult> CreateIncome([FromBody] CreateIncomeDto dto)
    {
        CommandResponse<CreateIncomeResponse> result = await mediator.Send(new CreateIncomeRequest
        {
            Description = dto.Description,
            Amount = dto.Amount,
            Date = dto.Date,
        });

        if (result.IsFailure)
            return result.GetErrorResponse();

        return Created();
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> UpdateIncome(int id, [FromBody] UpdateIncomeDto dto)
    {
        CommandResponse<Unit> result = await mediator.Send(new UpdateIncomeRequest
        {
            IncomeId = id,
            Description = dto.Description,
            Amount = dto.Amount,
            Date = dto.Date,
        });

        if (result.IsFailure)
            return result.GetErrorResponse();

        return NoContent();
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteIncome(int id)
    {
        CommandResponse<Unit> result = await mediator.Send(new DeleteIncomeRequest { IncomeId = id });

        if (result.IsFailure)
            return result.GetErrorResponse();

        return NoContent();
    }
}
