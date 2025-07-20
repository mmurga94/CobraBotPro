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
    public async Task<AgentResponse> ProcessRequest(string message, int userId)
    {
        try
        {
            var executionSettings = new OpenAIPromptExecutionSettings
            {
                FunctionChoiceBehavior = FunctionChoiceBehavior.Auto()
            };

            const string systemPrompt = """
                Eres el asistente de CobrabotPro.
                Si necesitas crear algo usa las funciones create_*.
                Para listados usa list_*.
                Responde siempre en un tono profesional y cercano.
                """;

            var sessionId = $"user-{userId}";
            var history = chatHistoryService.GetOrCreateHistory(sessionId);

            // Solo agregar system message si es nueva conversación
            if (history.Count == 0)
            {
                history.AddSystemMessage(systemPrompt);
            }

            // Agregar mensaje del usuario
            history.AddUserMessage($"Usuario ID: {userId}\nConsulta: {message}");

            // Reducir historial si es necesario
            var optimizedHistory = chatHistoryOptimizer.ReduceHistory(history);

            // Optimizado: usar respuesta directa en lugar de streaming
            var result = await ChatCompletionService
                .GetChatMessageContentAsync(optimizedHistory, executionSettings, kernel: kernel);

            var responseContent = result.Content ?? string.Empty;

            // Agregar respuesta al historial
            history.AddAssistantMessage(responseContent);

            return new AgentResponse
            {
                Response = responseContent,
                Success = true
            };
        }
        catch (Exception ex)
        {
            Console.WriteLine($"Error processing request: {ex.Message}");
            // Log the exception here if logging is configured
            return new AgentResponse
            {
                Response = "Lo siento, ocurrió un error al procesar tu solicitud. Por favor, intenta nuevamente.",
                Success = false
            };
        }
    }
}