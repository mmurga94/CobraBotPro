using CobraBotPro.Application.AgentServices;
using CobraBotPro.Application.AgentServices.ChatService.Models;
using OpenAI.Chat;
using System.Text.Json;

namespace CobraBotPro.Infrastructure.AgentManagement;

internal class IntentionAnalyzer : IIntentionAnalyzer
{
    private readonly ChatClient _chatClient;

    public IntentionAnalyzer(ChatClient chatClient)
    {
        _chatClient = chatClient;
    }

    public async Task<IntentionResult> AnalyzeIntention(string originalMessage, string agentResponse)
    {
        try
        {
            var prompt = CreateAnalysisPrompt(originalMessage, agentResponse);
            var response = await _chatClient.CompleteChatAsync(prompt);
            return ParseIntentionResponse(response.Value.Content[0].Text);
        }
        catch (Exception)
        {
            // Log error and return fallback
            return new IntentionResult 
            { 
                Type = ActionType.ERROR, 
                Confidence = 0.0 
            };
        }
    }

    private string CreateAnalysisPrompt(string originalMessage, string agentResponse)
    {
        return $@"Usuario pidió: ""{originalMessage}""
Asistente respondió: ""{agentResponse}""

Analiza cuál era la INTENCIÓN PRINCIPAL del usuario (no las operaciones técnicas que se ejecutaron).

Opciones disponibles:
- CONSULTAR_DEUDORES: Quería ver/listar sus deudores
- CONSULTAR_DEUDAS: Quería ver deudas específicas o todas las deudas
- CREAR_DEUDA: Quería agregar una nueva deuda a un deudor existente
- CREAR_DEUDOR: Quería registrar un nuevo deudor únicamente
- REGISTRAR_PAGO: Quería registrar un pago
- CREAR_DEUDOR_Y_DEUDA: Quería crear un deudor nuevo Y asignarle una deuda
- CONSULTAR_PAGOS: Quería ver información de pagos
- DATA_RETRIEVED: Solo consultó información general
- ERROR: Hubo algún problema o error

Responde ÚNICAMENTE con un JSON válido en este formato:
{{""intention"": ""CREAR_DEUDA"", ""confidence"": 0.95}}";
    }


    private IntentionResult ParseIntentionResponse(string response)
    {
        try
        {
            var cleanResponse = response.Trim();
            if (cleanResponse.StartsWith("```json"))
            {
                cleanResponse = cleanResponse.Substring(7);
            }
            if (cleanResponse.EndsWith("```"))
            {
                cleanResponse = cleanResponse.Substring(0, cleanResponse.Length - 3);
            }
            cleanResponse = cleanResponse.Trim();

            var jsonDoc = JsonDocument.Parse(cleanResponse);
            var intentionStr = jsonDoc.RootElement.GetProperty("intention").GetString();
            var confidence = jsonDoc.RootElement.GetProperty("confidence").GetDouble();

            if (Enum.TryParse<ActionType>(intentionStr, out var actionType))
            {
                return new IntentionResult
                {
                    Type = actionType,
                    Confidence = confidence
                };
            }

            return new IntentionResult 
            { 
                Type = ActionType.ERROR, 
                Confidence = 0.0 
            };
        }
        catch
        {
            return new IntentionResult 
            { 
                Type = ActionType.ERROR, 
                Confidence = 0.0 
            };
        }
    }
}