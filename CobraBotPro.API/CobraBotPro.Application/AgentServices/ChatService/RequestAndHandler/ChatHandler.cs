using CobraBotPro.Application.AgentServices.ChatService.Models;
using CobraBotPro.Application.AgentServices.Models;
using MediatR;

namespace CobraBotPro.Application.AgentServices.ChatService.RequestAndHandler;
internal class ChatHandler(IAgentService chatService)
    : IRequestHandler<ChatRequest, ChatResponse>
{
    public async Task<ChatResponse> Handle(ChatRequest request, CancellationToken cancellationToken)
    {
        var agentResponse = await chatService.ProcessRequest(request.Message, request.UserId);
        return new ChatResponse { Response = agentResponse.Response };
    }
}