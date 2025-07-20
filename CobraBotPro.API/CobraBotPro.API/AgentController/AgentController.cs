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
    [HttpPost("user/{userId}")]
    public async Task<string> Post([FromBody] string request, int userId)
    {
        ChatResponse chatResponse = await mediator.Send(new ChatRequest
        {
            Message = request,
            UserId = userId
        });
        return chatResponse.Response;
    }
}
