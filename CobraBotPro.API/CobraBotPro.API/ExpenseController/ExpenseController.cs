using CobraBotPro.API.Common;
using CobraBotPro.API.ExpenseController.Dtos;
using CobraBotPro.Application.Common;
using CobraBotPro.Application.ExpenseServices.BulkCreateExpenses.RequestAndHandler;
using CobraBotPro.Application.ExpenseServices.CreateExpense.Models;
using CobraBotPro.Application.ExpenseServices.CreateExpense.RequestAndHandler;
using CobraBotPro.Application.ExpenseServices.DeleteExpense.RequestAndHandler;
using CobraBotPro.Application.ExpenseServices.UpdateExpense.RequestAndHandler;
using CobraBotPro.Application.ExpenseServices.ReconcileExpenses.RequestAndHandler;
using CobraBotPro.Application.ExpenseServices.ExtractExpensesFromImage.Models;
using CobraBotPro.Application.ExpenseServices.ExtractExpensesFromImage.RequestAndHandler;
using CobraBotPro.Application.ExpenseServices.ExtractExpensesFromImageDemo.RequestAndHandler;
using CobraBotPro.Application.ExpenseServices.GetExpenses.Models;
using CobraBotPro.Application.ExpenseServices.GetExpenses.RequestAndHandler;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace CobraBotPro.API.ExpenseController;

[Route("api/expenses")]
[ApiController]
[Authorize]
public class ExpenseController(IMediator mediator, IUserSettingsRepository userSettingsRepository) : ControllerBase
{
    [HttpGet]
    public async Task<IEnumerable<GetExpensesResponse>> GetExpenses([FromQuery] DateTime? startDate, [FromQuery] DateTime? endDate)
    {
        return await mediator.Send(new GetExpensesRequest { StartDate = startDate, EndDate = endDate });
    }

    [HttpPost]
    public async Task<IActionResult> CreateExpense([FromBody] CreateExpenseDto dto)
    {
        CreateExpenseRequest request = new()
        {
            Amount = dto.Amount,
            Description = dto.Description,
            Date = dto.Date,
            CategoryId = dto.CategoryId,
            PaymentMethodId = dto.PaymentMethodId,
            Currency = dto.Currency,
            Detail = dto.Detail,
            TagIds = dto.TagIds ?? [],
        };

        CommandResponse<CreateExpenseResponse> result = await mediator.Send(request);

        if (result.IsFailure)
        {
            return result.GetErrorResponse();
        }

        return Created();
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> UpdateExpense(int id, [FromBody] UpdateExpenseDto dto)
    {
        var result = await mediator.Send(new UpdateExpenseRequest
        {
            ExpenseId = id,
            Amount = dto.Amount,
            Description = dto.Description,
            Date = dto.Date,
            CategoryId = dto.CategoryId,
            PaymentMethodId = dto.PaymentMethodId,
            Currency = dto.Currency,
            Detail = dto.Detail,
            TagIds = dto.TagIds ?? [],
        });

        if (result.IsFailure)
            return result.GetErrorResponse();

        return NoContent();
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteExpense(int id)
    {
        CommandResponse<Unit> result = await mediator.Send(new DeleteExpenseRequest { ExpenseId = id });

        if (result.IsFailure)
        {
            return result.GetErrorResponse();
        }

        return NoContent();
    }

    [HttpPost("extract-from-image")]
    public async Task<IEnumerable<ExtractedExpenseItemResponse>> ExtractFromImage(IFormFile image)
    {
        var settings = await userSettingsRepository.GetByUserIdAsync();
        var localCurrency = settings?.LocalCurrency.ToString() ?? "PEN";

        using var stream = image.OpenReadStream();
        return await mediator.Send(new ExtractExpensesFromImageRequest
        {
            ImageStream = stream,
            ContentType = image.ContentType,
            LocalCurrency = localCurrency,
        });
    }

    // Endpoint público usado por el onboarding (antes del login/paywall): extrae los gastos
    // de una foto sin requerir sesión. No persiste nada ni consulta datos de usuarios.
    // Protegido con rate limiting por IP para acotar costo/abuso de la llamada de visión.
    [AllowAnonymous]
    [EnableRateLimiting("demo-extract")]
    [HttpPost("extract-from-image-demo")]
    public async Task<IEnumerable<ExtractedExpenseItemResponse>> ExtractFromImageDemo(IFormFile image, [FromQuery] string currency = "PEN")
    {
        using var stream = image.OpenReadStream();
        return await mediator.Send(new ExtractExpensesFromImageDemoRequest
        {
            ImageStream = stream,
            ContentType = image.ContentType,
            LocalCurrency = currency,
        });
    }

    [HttpPost("reconcile")]
    public async Task<IActionResult> ReconcileExpenses()
    {
        var result = await mediator.Send(new ReconcileExpensesRequest());
        return Ok(result);
    }

    [HttpPost("bulk")]
    public async Task<IActionResult> BulkCreate([FromBody] BulkCreateExpensesDto dto)
    {
        await mediator.Send(new BulkCreateExpensesRequest
        {
            Expenses = dto.Expenses.Select(e => new BulkExpenseItem(e.Amount, e.Description, e.Date, e.CategoryId, e.Currency, e.Detail, e.TagIds, e.PaymentMethodId)),
        });

        return Created();
    }
}
