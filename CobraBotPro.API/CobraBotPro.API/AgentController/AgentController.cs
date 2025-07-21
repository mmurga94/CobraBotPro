using CobraBotPro.Application.AgentServices.ChatService.Models;
using CobraBotPro.Application.AgentServices.ChatService.RequestAndHandler;
using MediatR;
using Microsoft.AspNetCore.Mvc;

namespace CobraBotPro.API.AgentController;
[Route("api/agent")]
[ApiController]
public class AgentController(IMediator mediator)
    : ControllerBase
{
    [HttpPost("chat")]
    public async Task<string> Post([FromBody] string request)
    {
        ChatResponse chatResponse = await mediator.Send(new ChatRequest
        {
            Message = request
        });
        return chatResponse.Response;
    }
}
