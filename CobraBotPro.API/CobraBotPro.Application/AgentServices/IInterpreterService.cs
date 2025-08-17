namespace CobraBotPro.Application.AgentServices;
public interface IInterpreterService
{
    Task<string> GetTextToSpeech(string text);
}
