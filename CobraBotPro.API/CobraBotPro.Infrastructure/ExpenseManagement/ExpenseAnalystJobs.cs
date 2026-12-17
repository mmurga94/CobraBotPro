using CobraBotPro.Application.ExpenseServices.AskExpenseAnalyst;
using CobraBotPro.Application.Services;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;

namespace CobraBotPro.Infrastructure.ExpenseManagement;

/// <summary>
/// Singleton: los análisis en curso y sus respuestas viven en memoria una hora, por usuario y requestId.
/// Si el contenedor se reinicia se pierden, pero la app reenvía la pregunta completa con el mismo
/// requestId y el análisis vuelve a arrancar solo.
/// </summary>
internal class ExpenseAnalystJobs(
    IServiceScopeFactory scopeFactory,
    IMemoryCache cache,
    ILogger<ExpenseAnalystJobs> logger) : IExpenseAnalystJobs
{
    /// <summary>
    /// Lo que espera cada llamada antes de responder "pending": por debajo de los timeouts de proxies y
    /// conexiones móviles. La app vuelve a preguntar enseguida.
    /// </summary>
    internal TimeSpan MaxWait { get; init; } = TimeSpan.FromSeconds(25);

    // Cuánto se guarda la respuesta para que la app la recupere al volver.
    private static readonly TimeSpan Retention = TimeSpan.FromHours(1);

    public async Task<AnalystJobResult> GetOrStartAsync(
        Guid userId, string requestId, IReadOnlyList<AnalystMessage> messages, CancellationToken cancellationToken)
    {
        var key = $"expense-analyst:{userId}:{requestId}";
        var job = cache.GetOrCreate(key, entry =>
        {
            entry.AbsoluteExpirationRelativeToNow = Retention;
            return StartDetached(() => AnswerAsync(userId, messages));
        })!;

        // Se espera sin propagar la cancelación al análisis: si el teléfono se desconecta, solo se deja
        // de esperar; el análisis sigue y la respuesta queda en caché.
        await Task.WhenAny(job, Task.Delay(MaxWait, cancellationToken));

        if (!job.IsCompleted) return new AnalystJobResult(AnalystJobStatus.Pending);
        if (job.IsCompletedSuccessfully) return job.Result;

        // Falló: se descarta para que el próximo intento con el mismo requestId lo vuelva a correr.
        cache.Remove(key);
        return new AnalystJobResult(AnalystJobStatus.Failed);
    }

    private async Task<AnalystJobResult> AnswerAsync(Guid userId, IReadOnlyList<AnalystMessage> messages)
    {
        try
        {
            // Scope propio: los servicios del request (DbContext incluido) se liberan cuando este termina.
            await using var scope = scopeFactory.CreateAsyncScope();
            using var userScope = scope.ServiceProvider.GetRequiredService<ICurrentUserService>().BeginUserScope(userId);

            // Se cuenta una vez por pregunta: mientras espera, la app vuelve a preguntar con el mismo requestId
            // y eso no llega hasta acá.
            var question = await scope.ServiceProvider.GetRequiredService<AnalystQuota>().TakeAsync();
            if (question is null)
                return new AnalystJobResult(AnalystJobStatus.Done, AnalystQuota.LimitReachedMessage(DateTime.UtcNow), Remaining: 0);

            var data = scope.ServiceProvider.GetRequiredService<ExpenseAnalystData>();
            var analyst = scope.ServiceProvider.GetRequiredService<IExpenseAnalystService>();

            // Solo lo básico va en el prompt (moneda, fecha, categorías); los gastos, hábitos,
            // presupuestos e ingresos los consulta el modelo con sus herramientas.
            var answer = await analyst.AnswerAsync(await data.GetContextAsync(), messages, question.Depth, CancellationToken.None);
            return new AnalystJobResult(AnalystJobStatus.Done, answer.Text, question.Remaining, answer.BudgetsChanged);
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Falló el análisis de gastos del usuario {UserId}.", userId);
            throw;
        }
    }

    /// <summary>
    /// Corre el trabajo sin el contexto del request (HttpContext, scopes de logging): vive más que el
    /// request que lo inició.
    /// </summary>
    private static Task<AnalystJobResult> StartDetached(Func<Task<AnalystJobResult>> work)
    {
        using (ExecutionContext.SuppressFlow())
        {
            return Task.Run(work);
        }
    }
}
