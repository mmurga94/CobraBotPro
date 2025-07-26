using CobraBotPro.Application.AgentServices.Models;

namespace CobraBotPro.Application.AgentServices;
public interface IAgentService
{
    Task<AgentResponse?> ProcessRequest(string message, int userId);
}
