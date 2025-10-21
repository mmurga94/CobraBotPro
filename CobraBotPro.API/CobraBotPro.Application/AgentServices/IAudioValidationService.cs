namespace CobraBotPro.Application.AgentServices;

public interface IAudioValidationService
{
    Task<AudioValidationResult> ValidateAudioDuration(Stream audioStream, string fileName, TimeSpan maxDuration);
}

public record AudioValidationResult(bool IsValid, TimeSpan Duration, string? ErrorMessage = null);
