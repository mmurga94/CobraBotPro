namespace CobraBotPro.Application.AgentServices.Models;
public class AgentResponse
{
    public string Response { get; set; } = string.Empty;
    
    public bool Success { get; set; }

    public string Action { get; set; } = string.Empty;

    public string UserInitialIntention { get; set; } = string.Empty;
}
