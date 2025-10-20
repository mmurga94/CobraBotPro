using CobraBotPro.API.Attributes;
using CobraBotPro.Application.AgentServices;
using CobraBotPro.Application.AgentServices.ChatService.Models;
using CobraBotPro.Application.AgentServices.ChatService.RequestAndHandler;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CobraBotPro.API.AgentController;
[Route("api/agent")]
[ApiController]
[Authorize]
public class AgentController(IMediator mediator, ISpeechToTextService audioService)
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

    [HttpPost]
    [RequirePremium]
    public async Task<IActionResult> Post(IFormFile audioFile)
    {
        using Stream stream = audioFile.OpenReadStream();
        string message = await audioService.GetText(stream, audioFile.FileName);

        if (string.IsNullOrEmpty(message))
        {
            return BadRequest("Invalid request");
        }

        EnhancedChatRequest request = new()
        {
            Message = message
        };

        EnhancedChatResponse chatResponse = await mediator.Send(request);
        return Ok(chatResponse);
    }
}
