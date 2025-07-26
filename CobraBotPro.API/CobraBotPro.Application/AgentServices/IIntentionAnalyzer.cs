using CobraBotPro.Application.AgentServices.ChatService.Models;

namespace CobraBotPro.Application.AgentServices;

public interface IIntentionAnalyzer
{
    Task<IntentionResult> AnalyzeIntention(string originalMessage, string agentResponse, string agentAction);
}

public class IntentionResult
{
    public ActionType Type { get; set; }
    public double Confidence { get; set; }
}