using CobraBotPro.Application.AgentServices.ChatService.Models;
using CobraBotPro.Application.AgentServices.Models;
using CobraBotPro.Application.Services;
using MediatR;

namespace CobraBotPro.Application.AgentServices.ChatService.RequestAndHandler;
internal class ChatHandler(IAgentService chatService, ICurrentUserService currentUserService)
    : IRequestHandler<ChatRequest, ChatResponse>
{
    public async Task<ChatResponse> Handle(ChatRequest request, CancellationToken cancellationToken)
    {
        var userId = currentUserService.GetCurrentUserId();
        var agentResponse = await chatService.ProcessRequest(request.Message, userId);
        return new ChatResponse { Response = agentResponse?.Response ??  string.Empty };
    }
}