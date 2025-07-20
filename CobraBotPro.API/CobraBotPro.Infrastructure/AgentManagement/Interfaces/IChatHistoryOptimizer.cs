using Microsoft.SemanticKernel.ChatCompletion;

namespace CobraBotPro.Infrastructure.AgentManagement.Interfaces;

public interface IChatHistoryOptimizer
{
    ChatHistory ReduceHistory(ChatHistory history, int maxTokens = 4000);
    int EstimateTokenCount(ChatHistory history);
}