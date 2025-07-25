using CobraBotPro.Application.AgentServices.ChatService.Models;

namespace CobraBotPro.Application.AgentServices;

public interface IDataParser
{
    Task<object?> ParseDataFromResponse(ActionType actionType, string agentResponse, string originalMessage);
}