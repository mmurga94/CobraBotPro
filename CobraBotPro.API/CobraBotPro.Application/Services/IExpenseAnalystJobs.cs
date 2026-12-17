namespace CobraBotPro.Application.Services;

/// <summary>
/// Corre el analista fuera del request HTTP. Si el teléfono se desconecta mientras espera (el usuario
/// sale de la app y Android corta la conexión), el análisis sigue y la respuesta queda guardada: la app
/// vuelve a preguntar con el mismo requestId y la recibe.
/// </summary>
public interface IExpenseAnalystJobs
{
    /// <summary>
    /// Arranca el análisis de esta pregunta si todavía no existe y espera un rato a que termine. Si no
    /// termina a tiempo devuelve <see cref="AnalystJobStatus.Pending"/>, y la app vuelve a preguntar.
    /// </summary>
    Task<AnalystJobResult> GetOrStartAsync(
        Guid userId, string requestId, IReadOnlyList<AnalystMessage> messages, CancellationToken cancellationToken);
}

public enum AnalystJobStatus { Pending, Done, Failed }

/// <param name="Remaining">Preguntas que le quedan en el mes después de esta. Null mientras sigue pensando.</param>
/// <param name="BudgetsChanged">Con la respuesta, el analista cambió algún presupuesto.</param>
public record AnalystJobResult(AnalystJobStatus Status, string? Answer = null, int? Remaining = null, bool BudgetsChanged = false);
