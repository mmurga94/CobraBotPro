using CobraBotPro.Application.AgentServices;
using CobraBotPro.Infrastructure.AgentManagement;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Options;
using System.Net.Http.Headers;
using System.Text.Json;

namespace CobraBotPro.Infrastructure.AudioManagement;
internal class AudioService(HttpClient httpClient, IConfiguration configuration) 
    : IAudioService
{
    private readonly string apiKey = configuration["Whisper:ApiKey"] ?? throw new InvalidOperationException("Whisper API Key is required");
    private readonly string endpoint = configuration["Whisper:Endpoint"] ?? throw new InvalidOperationException("Whisper Endpoint Key is required");

    public async Task<string> GetText(Stream audioFile, string fileName)
    {
        using MultipartFormDataContent content = new()
        {
            { new StringContent(LLMModels.whisper3large), "model" },
            { new StreamContent(audioFile), "file", fileName }
        };

        httpClient.DefaultRequestHeaders.Authorization =
            new AuthenticationHeaderValue("Bearer", apiKey);

        HttpResponseMessage response = await httpClient.PostAsync(endpoint, content);

        if (!response.IsSuccessStatusCode)
            throw new InvalidOperationException($"Transcripción falló: {response.StatusCode}");

        string json = await response.Content.ReadAsStringAsync();

        using JsonDocument doc = JsonDocument.Parse(json);
        string text = doc.RootElement.GetProperty("text").GetString() ?? "";

        return text;
    }
}
