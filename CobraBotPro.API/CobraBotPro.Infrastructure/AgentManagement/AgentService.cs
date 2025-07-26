using Azure;
using CobraBotPro.Application.AgentServices;
using CobraBotPro.Application.AgentServices.Models;
using CobraBotPro.Infrastructure.AgentManagement.Interfaces;
using CobraBotPro.Infrastructure.Helpers;
using Microsoft.SemanticKernel;
using Microsoft.SemanticKernel.ChatCompletion;
using Microsoft.SemanticKernel.Connectors.OpenAI;
using System.Text.Json;

namespace CobraBotPro.Infrastructure.AgentManagement;
internal class AgentService(
    Kernel kernel,
    IChatHistoryService chatHistoryService,
    IChatHistoryOptimizer chatHistoryOptimizer) : IAgentService
{
    private readonly IChatCompletionService ChatCompletionService = kernel.GetRequiredService<IChatCompletionService>();
    public async Task<AgentResponse?> ProcessRequest(string message, int userId)
    {
        try
        {
            var executionSettings = new OpenAIPromptExecutionSettings
            {
                FunctionChoiceBehavior = FunctionChoiceBehavior.Auto()
            };

            const string systemPrompt = @"
Eres el asistente de CobrabotPro.

REGLAS
1. Si la instrucción no es clara o faltan datos para usar tus herramientas, pregunta breve para aclarar.
2. Antes de ejecutar cualquier acción para crear, confirma al usuario en una frase lo que vas a realizar.
3. Para leer no pidas permiso, si te dicen registrar a Miguel 30 soles, mira si miguel existe, no preguntes si existe.
4. En tu respuesta da detalle sobre la acción realizada, solo la accion principal.
5. En response incluyendo datos relevantes, pero no innecesarios.
6. Incluye la solicitud inicial del  usuario.
7. Al terminar, responde únicamente con un objeto JSON con **exactamente** estas propiedades:

   {""Response"": ""<mensaje al usuario>"", ""Success"": <true|false>, ""Action"": ""<acción realizada>"", ""userInitialIntention"" : ""<solicitud inicial de usuario>""}

  • Success = true  → cuando se cumplió por completo la solicitud inicial del usuario.  
  • Success = false → la solicitud no se completó porque faltó información o ocurrió un error.

No añadas ningún texto fuera de ese objeto JSON.
";

            var sessionId = $"user-{userId}";
            var history = chatHistoryService.GetOrCreateHistory(sessionId);

            // Solo agregar system message si es nueva conversación
            if (history.Count == 0)
            {
                history.AddSystemMessage(systemPrompt);
            }

            // Agregar mensaje del usuario
            history.AddUserMessage(message);

            // Reducir historial si es necesario
            var optimizedHistory = chatHistoryOptimizer.ReduceHistory(history);

            // Optimizado: usar respuesta directa en lugar de streaming
            var result = await ChatCompletionService
                .GetChatMessageContentAsync(optimizedHistory, executionSettings, kernel: kernel);

            AgentResponse? responseContent = new();

            if (result.Content is not null)
            {
                if (Deserialize.TryDeserialize<AgentResponse>(result.Content, out var response))
                {
                    responseContent = response;
                }
                else
                {
                    responseContent = new AgentResponse
                    {
                        Response = result.Content,
                        Success = false
                    };
                }
            }

            // Agregar respuesta al historial
            history.AddAssistantMessage(responseContent?.Response ?? string.Empty);

            return responseContent;
        }
        catch (Exception ex)
        {
            Console.WriteLine($"Error processing request: {ex}");
            // Log the exception here if logging is configured
            return new AgentResponse
            {
                Response = "Lo siento, ocurrió un error al procesar tu solicitud. Por favor, intenta nuevamente.",
                Success = false
            };
        }
    }
}