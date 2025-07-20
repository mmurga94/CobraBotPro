using CobraBotPro.Infrastructure.AgentManagement.Interfaces;
using Microsoft.SemanticKernel.ChatCompletion;

namespace CobraBotPro.Infrastructure.AgentManagement;

internal class ChatHistoryReducer : IChatHistoryOptimizer
{
    private const double TokensPerWord = 1.3; // Aproximación para español
    private const int MaxMessagesLimit = 20;

    public ChatHistory ReduceHistory(ChatHistory history, int maxTokens = 4000)
    {
        if (history.Count == 0)
            return history;

        var estimatedTokens = EstimateTokenCount(history);
        if (estimatedTokens <= maxTokens)
            return history;

        var reducedHistory = new ChatHistory();
        var messages = history.ToList();
        
        // Always preserve system messages
        var systemMessages = messages.Where(m => m.Role == AuthorRole.System).ToList();
        foreach (var systemMessage in systemMessages)
        {
            reducedHistory.Add(systemMessage);
        }

        // Preserve recent messages within token limit
        var nonSystemMessages = messages.Where(m => m.Role != AuthorRole.System).ToList();
        var recentMessages = nonSystemMessages.TakeLast(MaxMessagesLimit).ToList();
        
        int currentTokens = systemMessages.Sum(m => EstimateTokenCount(m.Content ?? string.Empty));
        
        // Add messages from most recent, checking token limits
        for (int i = recentMessages.Count - 1; i >= 0; i--)
        {
            var message = recentMessages[i];
            var messageTokens = EstimateTokenCount(message.Content ?? string.Empty);
            
            if (currentTokens + messageTokens <= maxTokens)
            {
                reducedHistory.Insert(reducedHistory.Count, message);
                currentTokens += messageTokens;
            }
            else
            {
                break;
            }
        }

        return reducedHistory;
    }

    public int EstimateTokenCount(ChatHistory history)
    {
        return history.Sum(message => EstimateTokenCount(message.Content ?? string.Empty));
    }

    private int EstimateTokenCount(string text)
    {
        if (string.IsNullOrEmpty(text))
            return 0;

        var words = text.Split(new[] { ' ', '\n', '\r', '\t' }, StringSplitOptions.RemoveEmptyEntries);
        return (int)Math.Ceiling(words.Length * TokensPerWord);
    }
}