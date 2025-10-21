using CobraBotPro.API.Attributes;
using CobraBotPro.Application.AgentServices;
using CobraBotPro.Application.AgentServices.ChatService.Models;
using CobraBotPro.Application.AgentServices.ChatService.RequestAndHandler;
using CobraBotPro.Application.Services;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CobraBotPro.API.AgentController;
[Route("api/agent")]
[ApiController]
[Authorize]
public class AgentController(
    IMediator mediator,
    ISpeechToTextService audioService,
    IAudioValidationService audioValidationService,
    IUsageService usageService)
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

        // Validar duración del audio (máximo 1 minuto)
        var validationResult = await audioValidationService.ValidateAudioDuration(
            stream,
            audioFile.FileName,
            TimeSpan.FromMinutes(1));

        if (!validationResult.IsValid)
        {
            return BadRequest(new { error = $"{validationResult.ErrorMessage}. Por favor vuelve a grabar tu mensaje sin sobre pasar el limite."});
        }

        string message = await audioService.GetText(stream, audioFile.FileName);

        if (string.IsNullOrEmpty(message))
        {
            return BadRequest(new { error = "No se reconocio ningun mensaje. Por favor vuelve a grabar tu mensaje." });
        }

        EnhancedChatRequest request = new()
        {
            Message = message
        };

        EnhancedChatResponse chatResponse = await mediator.Send(request);

        // Incrementar contador de uso solo si el mensaje se procesó exitosamente
        await usageService.IncrementVoiceMessageUsageAsync();

        return Ok(chatResponse);
    }
}
