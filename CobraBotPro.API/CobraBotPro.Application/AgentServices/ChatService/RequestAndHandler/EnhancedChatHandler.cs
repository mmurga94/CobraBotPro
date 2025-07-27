using CobraBotPro.Application.AgentServices.ChatService.Models;
using CobraBotPro.Application.AgentServices.Models;
using CobraBotPro.Application.Services;
using MediatR;

namespace CobraBotPro.Application.AgentServices.ChatService.RequestAndHandler;

internal class EnhancedChatHandler(
    IAgentService agentService,
    ICurrentUserService currentUserService)
    : IRequestHandler<EnhancedChatRequest, EnhancedChatResponse>
{
    public async Task<EnhancedChatResponse> Handle(EnhancedChatRequest request, CancellationToken cancellationToken)
    {
        try
        {
            var userId = currentUserService.GetCurrentUserId();

            AgentResponse agentResult = await agentService.ProcessRequest(request.Message, userId);

            return new EnhancedChatResponse
            {
                SpeechText = agentResult.Response,
                Success = agentResult.Success
            };
        }
        catch (Exception)
        {
            // Log the exception if logging is configured
            return new EnhancedChatResponse
            {
                SpeechText = "Lo siento, ocurrió un error al procesar tu solicitud. Revise manualmente si la solicitud procedio" +
                "sino vuelva a intentarlo",
                Success = false
            };
        }
    }
}