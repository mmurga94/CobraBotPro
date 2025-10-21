namespace CobraBotPro.Application.Services;

public interface IUsageService
{
    Task<int> GetRemainingFreeVoiceMessagesAsync();
    Task<bool> CanSendVoiceMessageAsync();
    Task IncrementVoiceMessageUsageAsync();
}
