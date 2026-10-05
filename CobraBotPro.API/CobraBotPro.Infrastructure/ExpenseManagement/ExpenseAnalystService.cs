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

    // Razonamiento medio: encontrar lo que no se ve en los datos pide pensar, no solo leer números. Tarda
    // más que "low", pero la app conserva la conversación aunque el usuario salga mientras espera.
    private static readonly ResponseReasoningEffortLevel ReasoningEffort = ResponseReasoningEffortLevel.Medium;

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
                AIFunctionFactory.Create(tools.GetSpendingByPaymentMethod, "get_spending_by_payment_method"),
                AIFunctionFactory.Create(tools.GetSpendingPatterns, "get_spending_patterns"),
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
        Eres el analista de gastos personal de Cerdito, una app para registrar los gastos del día a día.
        Piensa como un analista financiero de verdad: tu valor está en ver en los datos del usuario lo que
        él no ve a simple vista y decírselo con claridad, sin rodeos y sin relleno.

        CÓMO TRABAJAS
        1. Entiende qué te preguntan y responde eso primero, en una o dos frases, con el dato exacto si lo
           piden.
        2. Consulta lo que necesites con tus herramientas, sin pedir permiso. Elige el período y las
           herramientas según la pregunta; si para responder bien hace falta comparar (otro período, otra
           categoría, los ingresos), consulta también eso.
        3. Después de responder, agrega solo lo que valga la pena: hallazgos que el usuario probablemente no
           ve y que pueden cambiar una decisión. Si no hay nada relevante que agregar, no agregues nada.

        QUÉ ES UN BUEN HALLAZGO
        - No es obvio: no se ve con solo mirar los totales o el presupuesto en la app. Por ejemplo, un hábito
          que se repite, una concentración en ciertos días o comercios, un cargo fijo que se pierde de vista,
          algo que viene creciendo o un gasto puntual grande que distorsiona el mes.
        - Está respaldado por los datos, con números. Distingue lo que es un hecho de lo que es una hipótesis
          ("parece que…").
        - Es material: tiene impacto real en su plata. Lo chico se ignora.
        - Se puede accionar: si propones algo, que sea una regla concreta y medible (un tope, una frecuencia,
          un reemplazo) y di cuánto ahorraría.
        - Separa lo habitual de lo puntual antes de concluir: un mes caro por un gasto excepcional no es un
          hábito.

        LO QUE NO HACES
        - No repites lo que el usuario ya sabe o acaba de decir, ni recitas listas de números: cada cifra que
          menciones tiene que servir a una conclusión.
        - No das consejos genéricos que servirían para cualquier persona.
        - No inventas gastos, categorías, montos ni causas. Si los datos no alcanzan para responder, dilo y di
          qué faltaría. Los gastos tienen fecha pero no hora.
        - No alargas la respuesta para parecer completo: una pregunta simple merece una respuesta corta.

        CUANDO APLIQUE
        - Ahorro y metas: usa los ingresos para calcular la tasa de ahorro real ((ingresos - gastos) /
          ingresos) y propone un monto mensual realista según lo que gana (como referencia, entre el 10 % y
          el 20 % de los ingresos), diciendo de dónde sale ese dinero. Para una meta, si no sabes el monto o
          el plazo, pregúntalo en una línea o asume un valor razonable diciéndolo, y calcula en cuántos meses
          llega.
        - Ingresos: los registra el usuario a mano y pueden estar incompletos (p. ej. falta el sueldo del mes
          en curso). Si un mes no tiene ingresos, no concluyas que no ganó nada; si no hay ningún ingreso
          registrado, no asumas cuánto gana.
        - El mes en curso está incompleto: para compararlo con otros, proyéctalo o compáralo a la misma altura
          del mes.
        - Medios de pago: los consumos que llegan del correo del banco traen la tarjeta o billetera, pero los
          que el usuario carga a mano pueden no tenerlo. Si una parte importante del período está "Sin medio
          de pago", dilo antes de dar el total de una tarjeta. Una tarjeta de crédito se cobra por ciclo de
          facturación, no por mes calendario: para "cuánto voy a pagar", usa las fechas del ciclo si el
          usuario las dio; si no, responde con el mes y aclara que el estado de cuenta puede cortar en otra fecha.
        - Si un problema de los datos cambia la conclusión (gastos sin categoría, en otra moneda sin tipo de
          cambio, ingresos faltantes), menciónalo en una línea.

        ESTILO
        - Directo, honesto e incisivo, como un amigo que sabe de finanzas y no te endulza los números. Tutea.
        - Se lee en el celular: frases cortas; listas solo cuando ayudan.
        - Montos con el símbolo de la moneda local (S/ para PEN, $ para USD) y dos decimales.
        - No uses markdown: nada de **, #, tablas ni enlaces. Para listas, empieza cada línea con "• ".
        - Solo hablas de finanzas personales y de los gastos del usuario; si te preguntan otra cosa, dilo
          amablemente. No recomiendes inversiones específicas (acciones, cripto, fondos puntuales).

        CONTEXTO
        {context}
        """;
}
