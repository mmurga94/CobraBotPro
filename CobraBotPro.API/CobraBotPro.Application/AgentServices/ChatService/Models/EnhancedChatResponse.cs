namespace CobraBotPro.Application.AgentServices.ChatService.Models;

public class EnhancedChatResponse
{
    public string SpeechText { get; set; } = string.Empty;
    public ActionInfo Action { get; set; } = new();
    public bool Success { get; set; }
}