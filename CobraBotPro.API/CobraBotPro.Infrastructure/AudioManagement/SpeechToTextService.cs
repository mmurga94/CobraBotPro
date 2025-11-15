using CobraBotPro.Application.AgentServices;
using CobraBotPro.Infrastructure.AgentManagement;
using Microsoft.Extensions.Configuration;
using System.Net.Http.Headers;
using System.Text.Json;

namespace CobraBotPro.Infrastructure.AudioManagement;
internal class SpeechToTextService(HttpClient httpClient, IConfiguration configuration) 
    : ISpeechToTextService
{
    private readonly string apiKey = configuration["Fireworks:ApiKey"] ?? throw new InvalidOperationException("Se requiere la clave API de Fireworks");
    private readonly string endpoint = configuration["Fireworks:Endpoint"] ?? throw new InvalidOperationException("Se requiere el endpoint de Fireworks");

    public async Task<string> GetText(Stream audioFile, string fileName)
    {
        using MultipartFormDataContent content = new()
        {
            { new StringContent(LLMModels.whisper3large), "model" },
            { new StreamContent(audioFile), "file", fileName },
            { new StringContent("es"), "language" }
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
