namespace CobraBotPro.Application.Services;

public interface IExpenseAnalystService
{
    /// <summary>
    /// Responde la conversación del usuario con el analista financiero. El modelo consulta los gastos
    /// y presupuestos con herramientas; <paramref name="context"/> es lo básico (moneda, fecha,
    /// categorías). El último mensaje es la pregunta del usuario. Si lo pide, el modelo también cambia sus
    /// presupuestos.
    /// </summary>
    Task<AnalystAnswer> AnswerAsync(string context, IReadOnlyList<AnalystMessage> messages, AnalystDepth depth, CancellationToken cancellationToken);

    /// <summary>
    /// Consulta rápida: si el usuario puede hacer el gasto de <paramref name="question"/> ("¿puedo ir a
    /// comer afuera hoy?") y hasta cuánto. <paramref name="data"/> trae todo lo necesario (gastos,
    /// hábitos, presupuestos, ingresos y metas) para responder en una sola llamada, sin herramientas.
    /// </summary>
    Task<SpendCheck> CheckSpendAsync(string context, string data, string question, CancellationToken cancellationToken);
}

/// <param name="Role">"user" o "assistant".</param>
public record AnalystMessage(string Role, string Content);

/// <param name="BudgetsChanged">El analista cambió algún presupuesto porque el usuario se lo pidió.</param>
public record AnalystAnswer(string Text, bool BudgetsChanged = false);

/// <summary>
/// Deep: el modelo grande, que razona mejor los consejos. Light: uno unas 20 veces más barato (y más rápido),
/// para las preguntas que pasan del cupo del mes (ver AnalystQuota).
/// </summary>
public enum AnalystDepth { Deep, Light }

/// <param name="Verdict">"yes" (le alcanza), "limited" (sí, pero hasta <paramref name="MaxAmount"/>) o "no".</param>
/// <param name="MaxAmount">Hasta cuánto puede gastar en eso, en moneda local.</param>
/// <param name="Reason">Una o dos frases con el dato que decide.</param>
public record SpendCheck(string Verdict, decimal? MaxAmount, string Reason);
