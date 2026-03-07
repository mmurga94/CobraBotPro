using CobraBotPro.API.Common;
using CobraBotPro.API.PaymentController.Dtos;
using CobraBotPro.Application.PaymentServices.AddCascadePayment.RequestAndHandler;
using CobraBotPro.Application.PaymentServices.AddDirectPayment.RequestAndHandler;
using CobraBotPro.Application.PaymentServices.GetPaymentApplicationsByPayment.RequestAndHandler;
using CobraBotPro.Application.PaymentServices.GetPaymentsByDebtor.RequestAndHandler;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CobraBotPro.API.PaymentController;

[Route("api/payments")]
[ApiController]
[Authorize]
public class PaymentController(IMediator mediator) : ControllerBase
{
    [HttpPost("cascade")]
    public async Task<IActionResult> AddCascadePayment([FromBody] AddCascadePaymentDto dto)
    {
        var result = await mediator.Send(new AddCascadePaymentRequest
        {
            DebtorId = dto.DebtorId,
            TotalAmount = dto.TotalAmount,
            Description = dto.Description
        });

        if (result.IsFailure)
        {
            return result.GetErrorResponse();
        }

        return Ok(result.Data);
    }

    [HttpPost("direct")]
    public async Task<IActionResult> AddDirectPayment([FromBody] AddDirectPaymentDto dto)
    {
        var result = await mediator.Send(new AddDirectPaymentRequest
        {
            DebtorId = dto.DebtorId,
            AccountsReceivableId = dto.AccountsReceivableId,
            Amount = dto.Amount,
            Description = dto.Description
        });

        if (result.IsFailure)
        {
            return result.GetErrorResponse();
        }

        return Ok(result.Data);
    }

    [HttpGet("{paymentId}/applications")]
    public async Task<IActionResult> GetPaymentApplications(int paymentId)
    {
        var response = await mediator.Send(new GetPaymentApplicationsByPaymentRequest
        {
            PaymentId = paymentId
        });

        return Ok(response);
    }

    [HttpGet("debtor/{debtorId}")]
    public async Task<IActionResult> GetPaymentsByDebtor(int debtorId)
    {
        var response = await mediator.Send(new GetPaymentsByDebtorRequest
        {
            DebtorId = debtorId
        });

        return Ok(response);
    }
}