using CobraBotPro.API.BudgetController.Dtos;
using CobraBotPro.API.Common;
using CobraBotPro.Application.BudgetServices.BudgetTransfers.Models;
using CobraBotPro.Application.BudgetServices.BudgetTransfers.RequestAndHandler;
using CobraBotPro.Application.BudgetServices.CreateBudget.Models;
using CobraBotPro.Application.BudgetServices.CreateBudget.RequestAndHandler;
using CobraBotPro.Application.BudgetServices.DeleteBudget.RequestAndHandler;
using CobraBotPro.Application.BudgetServices.GetBudgetAverages.Models;
using CobraBotPro.Application.BudgetServices.GetBudgetAverages.RequestAndHandler;
using CobraBotPro.Application.BudgetServices.GetBudgets.Models;
using CobraBotPro.Application.BudgetServices.GetBudgets.RequestAndHandler;
using CobraBotPro.Application.BudgetServices.GetBudgetStatus.Models;
using CobraBotPro.Application.BudgetServices.GetBudgetStatus.RequestAndHandler;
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
    /// <param name="month">Mes del que se suman los movimientos entre partidas (cualquier día); sin valor, el de hoy.</param>
    [HttpGet]
    public async Task<IEnumerable<GetBudgetsResponse>> GetBudgets([FromQuery] DateOnly? month)
    {
        return await mediator.Send(new GetBudgetsRequest { Month = month });
    }

    /// <summary>Cómo va cada presupuesto hoy: lo gastado del mes y de la semana, y cuánto queda por día.</summary>
    [HttpGet("status")]
    public async Task<GetBudgetStatusResponse> GetStatus()
    {
        return await mediator.Send(new GetBudgetStatusRequest());
    }

    /// <summary>Gasto promedio por mes de cada categoría y super categoría en los últimos meses completos.</summary>
    [HttpGet("averages")]
    public async Task<GetBudgetAveragesResponse> GetAverages()
    {
        return await mediator.Send(new GetBudgetAveragesRequest());
    }

    [HttpPost]
    public async Task<IActionResult> CreateBudget([FromBody] CreateBudgetDto dto)
    {
        CreateBudgetRequest request = new()
        {
            CategoryId = dto.CategoryId,
            SuperCategoryId = dto.SuperCategoryId,
            Amount = dto.Amount,
            CategoryIds = dto.CategoryIds,
            Name = dto.Name,
            Color = dto.Color,
            Icon = dto.Icon,
            Kind = dto.Kind,
            WeeklyAmount = dto.WeeklyAmount,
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
            Kind = dto.Kind,
            WeeklyAmount = dto.WeeklyAmount,
            CategoryIds = dto.CategoryIds,
            Name = dto.Name,
            Color = dto.Color,
            Icon = dto.Icon,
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

    /// <param name="month">Cualquier día del mes; sin valor, el de hoy.</param>
    [HttpGet("transfers")]
    public async Task<IEnumerable<BudgetTransferResponse>> GetTransfers([FromQuery] DateOnly? month)
    {
        return await mediator.Send(new GetBudgetTransfersRequest { Month = month });
    }

    /// <summary>Mueve plata de un presupuesto a otro solo por un mes.</summary>
    [HttpPost("transfers")]
    public async Task<IActionResult> CreateTransfer([FromBody] CreateBudgetTransferDto dto)
    {
        CommandResponse<CreateBudgetTransferResponse> result = await mediator.Send(new CreateBudgetTransferRequest
        {
            FromBudgetId = dto.FromBudgetId,
            ToBudgetId = dto.ToBudgetId,
            Amount = dto.Amount,
            Month = dto.Month,
        });

        if (result.IsFailure)
            return result.GetErrorResponse();

        return Created((string?)null, result.Data);
    }

    [HttpDelete("transfers/{id}")]
    public async Task<IActionResult> DeleteTransfer(int id)
    {
        CommandResponse<Unit> result = await mediator.Send(new DeleteBudgetTransferRequest { Id = id });

        if (result.IsFailure)
            return result.GetErrorResponse();

        return NoContent();
    }
}
