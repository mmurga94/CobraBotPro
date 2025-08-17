namespace CobraBotPro.Application.AgentServices;
public interface ISpeechToTextService
{
    Task<string> GetText(Stream audioFile, string fileName);
}
