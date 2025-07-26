using CobraBotPro.Application.AgentServices.ChatService.Models;
using CobraBotPro.Application.AgentServices.Models;
using CobraBotPro.Application.Services;
using MediatR;

namespace CobraBotPro.Application.AgentServices.ChatService.RequestAndHandler;

internal class EnhancedChatHandler(
    IAgentService agentService,
    ICurrentUserService currentUserService,
    IIntentionAnalyzer intentionAnalyzer,
    IDataParser dataParser)
    : IRequestHandler<EnhancedChatRequest, EnhancedChatResponse>
{
    public async Task<EnhancedChatResponse> Handle(EnhancedChatRequest request, CancellationToken cancellationToken)
    {
        try
        {
            var userId = currentUserService.GetCurrentUserId();
            var originalMessage = request.Message;

            // 1. Procesar con Semantic Kernel
            var agentResult = await agentService.ProcessRequest(originalMessage, userId);

            if(agentResult is null)
            {
                return new EnhancedChatResponse
                {
                    SpeechText = string.Empty,
                    Action = new ActionInfo { Type = ActionType.ERROR, Data = null },
                    Success = false
                };
            }

            if (agentResult is not null && !agentResult.Success)
            {
                return new EnhancedChatResponse
                {
                    SpeechText = agentResult.Response,
                    Action = new ActionInfo { Type = ActionType.SE_NECESITA_MAS_INFORMACIÓN, Data = null },
                    Success = true
                };
            }

            // 2. Analizar intención
            var intention = await intentionAnalyzer.AnalyzeIntention(agentResult!.UserInitialIntention, agentResult.Response, agentResult.Action);

            if(intention.Type == ActionType.ACCION_NO_IDENTIFICADA)
            {
                return new EnhancedChatResponse
                {
                    SpeechText = agentResult.Response,
                    Action = new ActionInfo { Type = ActionType.ACCION_NO_IDENTIFICADA, Data = null },
                    Success = true
                };
            }

            // 3. Extraer datos según intención
            var actionData = await dataParser.ParseDataFromResponse(
                intention.Type,
                agentResult.Response,
                originalMessage
            );

            // 4. Construir respuesta estructurada
            return new EnhancedChatResponse
            {
                SpeechText = agentResult.Response,
                Action = new ActionInfo
                {
                    Type = intention.Type,
                    Data = actionData
                },
                Success = true
            };
        }
        catch (Exception)
        {
            // Log the exception if logging is configured
            return new EnhancedChatResponse
            {
                SpeechText = "Lo siento, ocurrió un error al procesar tu solicitud. Por favor, intenta nuevamente.",
                Action = new ActionInfo { Type = ActionType.ERROR, Data = null },
                Success = false
            };
        }
    }
}