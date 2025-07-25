using CobraBotPro.Application.AgentServices;
using OpenAI.Audio;

namespace CobraBotPro.Infrastructure.AudioManagement;
internal class AudioService(AudioClient audioClient) 
    : IAudioService
{
    public async Task<string> GetText(Stream audioFile, string fileName)
    {
        var options = new AudioTranscriptionOptions
        {
            ResponseFormat = AudioTranscriptionFormat.Simple,
            Language = "es"
        };

        AudioTranscription audioTranscription = await audioClient.TranscribeAudioAsync(
            audioFile,
            fileName,
            options
        );

        return audioTranscription.Text ?? string.Empty;
    }
}
