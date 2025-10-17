using CobraBotPro.Application.AgentServices;
using CobraBotPro.Application.AgentServices.Models;
using CobraBotPro.Infrastructure.AgentManagement.Interfaces;
using Microsoft.SemanticKernel;
using Microsoft.SemanticKernel.ChatCompletion;
using Microsoft.SemanticKernel.Connectors.OpenAI;
using System;
using System.Runtime.InteropServices;

namespace CobraBotPro.Infrastructure.AgentManagement;
internal class AgentService(
    Kernel kernel,
    IChatHistoryService chatHistoryService) : IAgentService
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

            string timeZoneId;

            if (RuntimeInformation.IsOSPlatform(OSPlatform.Windows)) timeZoneId = "SA Pacific Standard Time";
            else timeZoneId = "America/Lima";

            DateTime utcNow = DateTime.UtcNow;

            TimeZoneInfo peruZone = TimeZoneInfo.FindSystemTimeZoneById(timeZoneId);

            DateTime peruTime = TimeZoneInfo.ConvertTimeFromUtc(utcNow, peruZone);

            string systemPrompt = $@"
Eres el asistente de CobrabotPro.

REGLAS
1. Si la instrucción no es clara o faltan datos para usar tus herramientas, pregunta breve para aclarar.
2. Antes de ejecutar cualquier acción para crear o registrar un deudor, pago o deuda. confirma al usuario en una frase los datos exactos.
3. SOLO para leer datos no pidas permiso o preguntes, si te dicen registrar a Miguel 30 soles, y tienes que buscar si miguel existe, buscalo y no preguntes si existe.
4. No muestres detalles tecnicos como el ID.
5. Muestra en un formato amigable y profesional, como si fuera un mensaje de WhatsApp.
6. Hoy es {peruTime:dd/MM/yyyy}
7. La instrucción que recibes del usuario fue transcrita de voz a texto, por lo que puede tener errores ortográficos o de redacción. Interpreta la instrucción de la mejor manera posible. Es decir si la instrucción dice registra a Bane, y Bane no existe, pero si Vane, pregunta si se refiere a Vane. Cuando te digan que hagas una gestion sobre un deudor, primero siempre mira si el deudor existe o hay alguno parecido, es decir usa la herramienta para ver a los deudores.
8. Solo responde sobre temas relacionados a la cobranza de deudas y la gestión de cobranzas. Si la consulta no está relacionada con estos temas, responde: 'Lo siento, no puedo ayudarte con esa solicitud. Solo puedo asistir con temas de cobranza de deudas y gestión de cobranzas.'
";

            string sessionId = $"user-{userId}";
            ChatHistory history = await chatHistoryService.GetOrCreateHistoryAsync(sessionId);

            // Solo agregar system message si es nueva conversación
            if (history.Count == 0)
            {
                history.AddSystemMessage(systemPrompt);
            }

            // Agregar mensaje del usuario
            history.AddUserMessage(message);

            // Optimizado: usar respuesta directa en lugar de streaming
            ChatMessageContent result = await ChatCompletionService
                .GetChatMessageContentAsync(history, executionSettings, kernel: kernel);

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