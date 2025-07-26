using CobraBotPro.Application.AgentServices;
using CobraBotPro.Application.AgentServices.ChatService.Models;
using OpenAI;
using OpenAI.Chat;
using System.ClientModel;
using System.Text.Json;

namespace CobraBotPro.Infrastructure.AgentManagement;

internal class IntentionAnalyzer : IIntentionAnalyzer
{
    private readonly OpenAIClient _chatClient;

    public IntentionAnalyzer(OpenAIClient chatClient)
    {
        _chatClient = chatClient;
    }

    public async Task<IntentionResult> AnalyzeIntention(string originalMessage, string agentResponse, string agentAction)
    {
        try
        {
            var prompt = CreateAnalysisPrompt(originalMessage, agentResponse, agentAction);
            var response = await CompleteChatAsync(prompt, LLMModels.Gpt4_1Nano);
            IntentionResult intentionResult = ParseIntentionResponse(response.Value.Content[0].Text);

            if(intentionResult.Type == ActionType.ACCION_NO_IDENTIFICADA || intentionResult.Confidence < 0.8)
            {
                response = await CompleteChatAsync(prompt, LLMModels.Gpt4_1Mini);
                intentionResult = ParseIntentionResponse(response.Value.Content[0].Text);
            }

            return intentionResult;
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

    private string CreateAnalysisPrompt(string originalMessage, string agentResponse, string agentAction)
    {
        return $@"
Eres un clasificador de intenciones para CobrabotPro.
Devuelve SOLO un JSON con ""intention"" y ""confidence"" (0‑1).

### Usuario
""{originalMessage}""

### Respuesta del asistente
""{agentResponse}""

### Acción ejecutada
""{agentAction}""

### Opciones
- CONSULTAR_DEUDORES
- CONSULTAR_DEUDAS
- CREAR_DEUDA
- CREAR_DEUDOR
- REGISTRAR_PAGO
- CREAR_DEUDOR_Y_DEUDA
- CONSULTAR_PAGOS
- DATA_RETRIEVED
- ACCION_NO_IDENTIFICADA
- ERROR

### Ejemplos
1. Usuario: ""Apunta 40 soles a Carlos por almuerzo""
   {{""intention"":""CREAR_DEUDA"",""confidence"":0.95}}
2. Usuario: ""Carlos abonó 10 soles de su deuda""
   {{""intention"":""REGISTRAR_PAGO"",""confidence"":0.95}}

### Formato de salida
{{""intention"":""<OPCION>"",""confidence"":0.9}}";
    }

    private async Task<ClientResult<ChatCompletion>> CompleteChatAsync(string prompt, string model)
    {
        ChatClient client = _chatClient.GetChatClient(model);

        var opts = new ChatCompletionOptions
        {
            Temperature = 0,
            MaxOutputTokenCount = 64,
        };

        return await client.CompleteChatAsync([prompt], opts);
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