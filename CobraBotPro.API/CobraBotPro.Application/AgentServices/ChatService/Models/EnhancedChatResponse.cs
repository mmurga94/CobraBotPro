namespace CobraBotPro.Application.AgentServices.ChatService.Models;

public class EnhancedChatResponse
{
    public string SpeechText { get; set; } = string.Empty;

    public bool Success { get; set; }

    public string Speech { get; set; } = string.Empty;
}