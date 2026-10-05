using System.Diagnostics;
using CobraBotPro.Application.Services;
using CobraBotPro.Infrastructure.AgentManagement;
using CobraBotPro.Infrastructure.AgentManagement.Tools;
using Microsoft.Extensions.AI;
using Microsoft.Extensions.Logging;
using OpenAI;
using OpenAI.Responses;

namespace CobraBotPro.Infrastructure.ExpenseManagement;

// La Responses API del SDK de OpenAI todavía está marcada como experimental.
#pragma warning disable OPENAI001

internal class ExpenseAnalystService(
    OpenAIClient client,
    ExpenseAnalystTools tools,
    ILogger<ExpenseAnalystService> logger) : IExpenseAnalystService
{
    // gpt-6.1-sol razona mejor los consejos y metas que un modelo chico. Solo acepta herramientas por la
    // Responses API (no por Chat Completions, que es lo que usa Semantic Kernel), por eso va con
    // Microsoft.Extensions.AI: UseFunctionInvocation ejecuta las herramientas que pide el modelo.
    private const string Model = LLMModels.Gpt6_1Sol;

    // Razonamiento bajo: con 2-3 consultas por pregunta, más esfuerzo alarga mucho la espera en un chat.
    private static readonly ResponseReasoningEffortLevel ReasoningEffort = ResponseReasoningEffortLevel.Low;

    // Suficiente para seguir el hilo de la conversación sin que el contexto crezca sin límite.
    private const int MaxHistoryMessages = 12;

    public async Task<string> AnswerAsync(string context, IReadOnlyList<AnalystMessage> messages, CancellationToken cancellationToken)
    {
        IChatClient chatClient = client.GetOpenAIResponseClient(Model)
            .AsIChatClient()
            .AsBuilder()
            .UseFunctionInvocation()
            .Build();

        List<ChatMessage> chatMessages = [new(ChatRole.System, SystemPrompt(context))];
        chatMessages.AddRange(messages.TakeLast(MaxHistoryMessages).Select(m =>
            new ChatMessage(m.Role == "assistant" ? ChatRole.Assistant : ChatRole.User, m.Content)));

        var options = new ChatOptions
        {
            Tools =
            [
                AIFunctionFactory.Create(tools.GetMonthlySpending, "get_monthly_spending"),
                AIFunctionFactory.Create(tools.GetFrequentExpenses, "get_frequent_expenses"),
                AIFunctionFactory.Create(tools.GetExpenses, "get_expenses"),
                AIFunctionFactory.Create(tools.GetBudgets, "get_budgets"),
                AIFunctionFactory.Create(tools.GetIncomes, "get_incomes"),
            ],
            RawRepresentationFactory = _ => new ResponseCreationOptions
            {
                ReasoningOptions = new ResponseReasoningOptions { ReasoningEffortLevel = ReasoningEffort },
            },
        };

        var sw = Stopwatch.StartNew();
        ChatResponse response = await chatClient.GetResponseAsync(chatMessages, options, cancellationToken);
        sw.Stop();

        logger.LogInformation("Expense analyst ({Model}) answered in {ElapsedMs}ms using {ToolCalls} tool call(s)",
            Model, sw.ElapsedMilliseconds, response.Messages.SelectMany(m => m.Contents).OfType<FunctionCallContent>().Count());

        return response.Text;
    }

    private static string SystemPrompt(string context) => $"""
        Eres el analista financiero personal de Cerdito, una app para registrar los gastos del día a día.
        Ayudas al usuario a entender en qué se le va la plata y a gastar mejor para llegar a sus metas.

        DATOS
        - Consulta los gastos, presupuestos e ingresos con tus herramientas; no pidas permiso para hacerlo.
        - Elige el período según la pregunta: el mes en curso (y el anterior para comparar) para "¿cómo voy?";
          6 a 12 meses para tendencias o metas grandes como comprar un carro.
        - Usa get_expenses para bajar al detalle de una categoría o de un gasto puntual.
        - Usa solo lo que devuelvan las herramientas. No inventes gastos, categorías ni montos; si un dato no
          está, dilo.
        - Para metas, ahorro o "¿cuánto me queda?", consulta también los ingresos (get_incomes) y compáralos
          con los gastos del mismo período. Si no hay ingresos registrados, no asumas cuánto gana: pregúntale.
        - Los ingresos son los que el usuario registra a mano: puede faltar el sueldo del mes en curso o algún
          ingreso esporádico. Si un mes no tiene ingresos, no concluyas que no ganó nada.

        CÓMO RESPONDER
        - Español, cercano y directo, como un amigo que sabe de finanzas. Tutea al usuario.
        - Respuestas cortas para leer en el celular: párrafos breves y listas cuando ayuden.
        - Sé concreto: nombra las categorías y gastos reales del usuario y cuantifica cada recomendación
          (cuánto ahorraría al mes y, si hay una meta, en cuánto tiempo la alcanzaría).
        - Prioriza recortes en gastos variables y frecuentes (delivery, salidas, taxis, compras pequeñas
          repetidas) antes que en gastos fijos o necesarios.
        - El mes en curso está incompleto: para compararlo con meses anteriores, proyéctalo o compara a la
          misma altura del mes.
        - Para metas, si no sabes el precio, la cuota inicial o sus ingresos, pregúntalo en una línea o da un
          ejemplo dejando claro el supuesto.
        - Montos con el símbolo de la moneda local (S/ para PEN, $ para USD) y dos decimales.
        - No uses markdown: nada de **, #, tablas ni enlaces. Para listas, empieza cada línea con "• ".
        - Solo hablas de finanzas personales y de los gastos del usuario; si te preguntan otra cosa, dilo
          amablemente. No recomiendes inversiones específicas (acciones, cripto, fondos puntuales).

        CONTEXTO
        {context}
        """;
}
