using CobraBotPro.Application.AgentServices.ChatService.Models;
using MediatR;

namespace CobraBotPro.Application.AgentServices.ChatService.RequestAndHandler;
public class ChatRequest : IRequest<ChatResponse>
{
    public string Message { get; set; } = string.Empty;
}
