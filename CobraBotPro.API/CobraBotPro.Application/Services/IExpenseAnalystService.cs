namespace CobraBotPro.Application.Services;

public interface IExpenseAnalystService
{
    /// <summary>
    /// Responde la conversación del usuario con el analista financiero. El modelo consulta los gastos
    /// y presupuestos con herramientas; <paramref name="context"/> es lo básico (moneda, fecha,
    /// categorías). El último mensaje es la pregunta del usuario.
    /// </summary>
    Task<string> AnswerAsync(string context, IReadOnlyList<AnalystMessage> messages, CancellationToken cancellationToken);
}

/// <param name="Role">"user" o "assistant".</param>
public record AnalystMessage(string Role, string Content);
