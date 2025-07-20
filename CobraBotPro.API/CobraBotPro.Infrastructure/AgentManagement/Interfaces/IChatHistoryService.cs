using Microsoft.SemanticKernel.ChatCompletion;

namespace CobraBotPro.Infrastructure.AgentManagement.Interfaces;

public interface IChatHistoryService
{
    ChatHistory GetOrCreateHistory(string sessionId);
    void ClearHistory(string sessionId);
    bool HasHistory(string sessionId);
    void RemoveOldSessions();
}