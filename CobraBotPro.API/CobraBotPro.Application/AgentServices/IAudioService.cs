namespace CobraBotPro.Application.AgentServices;
public interface IAudioService
{
    Task<string> GetText(Stream audioFile, string fileName);
}
