using CobraBotPro.API.Common;
using CobraBotPro.API.PaymentMethodController.Dtos;
using CobraBotPro.Application.Common;
using CobraBotPro.Application.PaymentMethodServices.CreatePaymentMethod.Models;
using CobraBotPro.Application.PaymentMethodServices.CreatePaymentMethod.RequestAndHandler;
using CobraBotPro.Application.PaymentMethodServices.DeletePaymentMethod.RequestAndHandler;
using CobraBotPro.Application.PaymentMethodServices.GetPaymentMethods.Models;
using CobraBotPro.Application.PaymentMethodServices.GetPaymentMethods.RequestAndHandler;
using CobraBotPro.Application.PaymentMethodServices.UpdatePaymentMethod.RequestAndHandler;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CobraBotPro.API.PaymentMethodController;

[Route("api/payment-methods")]
[ApiController]
[Authorize]
public class PaymentMethodController(IMediator mediator) : ControllerBase
{
    [HttpGet]
    public async Task<IEnumerable<GetPaymentMethodsResponse>> GetPaymentMethods()
    {
        return await mediator.Send(new GetPaymentMethodsRequest());
    }

    [HttpPost]
    public async Task<IActionResult> CreatePaymentMethod([FromBody] CreatePaymentMethodDto dto)
    {
        CommandResponse<CreatePaymentMethodResponse> result = await mediator.Send(new CreatePaymentMethodRequest
        {
            Name = dto.Name,
            Type = dto.Type,
        });

        if (result.IsFailure)
            return result.GetErrorResponse();

        return Created((string?)null, result.Data);
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> UpdatePaymentMethod(int id, [FromBody] UpdatePaymentMethodDto dto)
    {
        CommandResponse<Unit> result = await mediator.Send(new UpdatePaymentMethodRequest
        {
            Id = id,
            Name = dto.Name,
            Type = dto.Type,
        });

        if (result.IsFailure)
            return result.GetErrorResponse();

        return NoContent();
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> DeletePaymentMethod(int id)
    {
        CommandResponse<Unit> result = await mediator.Send(new DeletePaymentMethodRequest { PaymentMethodId = id });

        if (result.IsFailure)
            return result.GetErrorResponse();

        return NoContent();
    }
}
