using CobraBotPro.Application.AgentServices.ChatService.Models;
using MediatR;

namespace CobraBotPro.Application.AgentServices.ChatService.RequestAndHandler;
public class ChatRequest : IRequest<ChatResponse>
{
    public int UserId { get; set; }
    public string Message { get; set; } = string.Empty;
}
