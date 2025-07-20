using CobraBotPro.Infrastructure.AgentManagement.Interfaces;
using Microsoft.SemanticKernel.ChatCompletion;
using System.Collections.Concurrent;

namespace CobraBotPro.Infrastructure.AgentManagement;

internal class ChatHistoryService : IChatHistoryService
{
    private readonly ConcurrentDictionary<string, ChatHistoryEntry> _chatHistories = new();
    private readonly TimeSpan _sessionTimeout = TimeSpan.FromHours(2);

    public ChatHistory GetOrCreateHistory(string sessionId)
    {
        var entry = _chatHistories.GetOrAdd(sessionId, _ => new ChatHistoryEntry
        {
            History = new ChatHistory(),
            LastAccessed = DateTime.UtcNow
        });

        entry.LastAccessed = DateTime.UtcNow;
        return entry.History;
    }

    public void ClearHistory(string sessionId)
    {
        _chatHistories.TryRemove(sessionId, out _);
    }

    public bool HasHistory(string sessionId)
    {
        return _chatHistories.ContainsKey(sessionId);
    }

    public void RemoveOldSessions()
    {
        var cutoffTime = DateTime.UtcNow - _sessionTimeout;
        var expiredSessions = _chatHistories
            .Where(kvp => kvp.Value.LastAccessed < cutoffTime)
            .Select(kvp => kvp.Key)
            .ToList();

        foreach (var sessionId in expiredSessions)
        {
            _chatHistories.TryRemove(sessionId, out _);
        }
    }

    private class ChatHistoryEntry
    {
        public ChatHistory History { get; set; } = new();
        public DateTime LastAccessed { get; set; }
    }
}