using CobraBotPro.Application.EmailForwardingServices.GetEmailForwarding.Models;
using CobraBotPro.Application.EmailForwardingServices.GetEmailForwarding.RequestAndHandler;
using CobraBotPro.Application.EmailForwardingServices.RecordForwardingConfirmationOpened.RequestAndHandler;
using CobraBotPro.Application.EmailForwardingServices.RegenerateEmailForwardingAddress.RequestAndHandler;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CobraBotPro.API.EmailForwardingController;

[Route("api/email-forwarding")]
[ApiController]
[Authorize]
public class EmailForwardingController(IMediator mediator) : ControllerBase
{
    [HttpGet]
    public async Task<EmailForwardingResponse> Get()
        => await mediator.Send(new GetEmailForwardingRequest());

    [HttpPost("regenerate")]
    public async Task<EmailForwardingResponse> Regenerate()
        => await mediator.Send(new RegenerateEmailForwardingAddressRequest());

    [HttpPost("confirmation-opened")]
    public async Task<EmailForwardingResponse> ConfirmationOpened()
        => await mediator.Send(new RecordForwardingConfirmationOpenedRequest());
}
