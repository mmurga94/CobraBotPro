using CobraBotPro.Application.AgentServices;
using CobraBotPro.Application.AgentServices.Models;
using CobraBotPro.Infrastructure.AgentManagement.Interfaces;
using Microsoft.SemanticKernel;
using Microsoft.SemanticKernel.ChatCompletion;
using Microsoft.SemanticKernel.Connectors.OpenAI;

namespace CobraBotPro.Infrastructure.AgentManagement;
internal class AgentService(
    Kernel kernel,
    IChatHistoryService chatHistoryService,
    IChatHistoryOptimizer chatHistoryOptimizer) : IAgentService
{
    private readonly IChatCompletionService ChatCompletionService = kernel.GetRequiredService<IChatCompletionService>();
    public async Task<AgentResponse> ProcessRequest(string message, Guid userId)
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
2. Antes de ejecutar cualquier acción para crear o registrar algo como un deudor, pago o deuda, etc. confirma al usuario en una frase lo que vas a realizar y los datos a registrar.
3. Para leer datos no pidas permiso o preguntes, si te dicen registrar a Miguel 30 soles, y tienes que buscar si miguel existe, buscalo y no preguntes si existe.
4. No muestres detalles tecnicos como el ID.
5. Muestra en un formato amigable y profesional, como si fuera un mensaje de WhatsApp.
";

            string sessionId = $"user-{userId}";
            ChatHistory history = chatHistoryService.GetOrCreateHistory(sessionId);

            // Solo agregar system message si es nueva conversación
            if (history.Count == 0)
            {
                history.AddSystemMessage(systemPrompt);
            }

            // Agregar mensaje del usuario
            history.AddUserMessage(message);

            // Reducir historial si es necesario
            ChatHistory optimizedHistory = chatHistoryOptimizer.ReduceHistory(history);

            // Optimizado: usar respuesta directa en lugar de streaming
            ChatMessageContent result = await ChatCompletionService
                .GetChatMessageContentAsync(optimizedHistory, executionSettings, kernel: kernel);

            AgentResponse responseContent = new() { Response = result.Content ?? string.Empty, Success = true};

            // Agregar respuesta al historial
            history.AddAssistantMessage(responseContent.Response);

            return responseContent;
        }
        catch (Exception ex)
        {
            Console.WriteLine($"Error processing request: {ex}");
            // Log the exception here if logging is configured
            return new AgentResponse
            {
                Response = "Lo siento, ocurrió un error al procesar tu solicitud. Por favor, resvisé manualmente si la solicitud" +
                "procedio, sino vuelva a intentarlo",
                Success = false
            };
        }
    }
}