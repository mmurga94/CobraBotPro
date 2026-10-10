using CobraBotPro.Application.ExpenseServices.Analysis;
using CobraBotPro.Application.Services;
using CobraBotPro.Domain.RepositoryInterfaces;

namespace CobraBotPro.Application.ExpenseServices.AskExpenseAnalyst;

/// <summary>
/// Cupo mensual del Analista IA. La suscripción cuesta S/ 9 al mes y una pregunta con el modelo grande cuesta
/// unos US$ 0.05: las primeras del mes van con ese modelo y las siguientes con uno unas 20 veces más barato,
/// hasta un máximo que corta el abuso. "¿Puedo gastar?" no cuenta: siempre va con el modelo barato.
/// </summary>
public class AnalystQuota(IUserUsageRepository usageRepository, IUnitOfWork unitOfWork)
{
    public const int MonthlyQuestions = 100;
    public const int DeepQuestionsPerMonth = 10;

    /// <summary>
    /// Cuenta una pregunta nueva y dice con qué modelo va. Null si ya hizo las del mes. Los meses son en UTC,
    /// como el resto de UserUsage.
    /// </summary>
    public async Task<AnalystQuestion?> TakeAsync()
    {
        var usage = await usageRepository.GetOrCreateByUserIdAsync();
        if (usage.ShouldResetThisMonth()) usage.ResetForNewMonth();

        if (usage.MonthlyAnalystQuestionCount >= MonthlyQuestions) return null;

        var depth = usage.MonthlyAnalystQuestionCount < DeepQuestionsPerMonth ? AnalystDepth.Deep : AnalystDepth.Light;
        usage.IncrementAnalystQuestionCount();
        await unitOfWork.SaveChangesAsync();

        return new AnalystQuestion(depth, MonthlyQuestions - usage.MonthlyAnalystQuestionCount);
    }

    /// <summary>Lo que responde el analista cuando ya no le quedan preguntas en el mes.</summary>
    public static string LimitReachedMessage(DateTime utcNow)
    {
        var renewsOn = new DateTime(utcNow.Year, utcNow.Month, 1).AddMonths(1);
        return $"Ya hiciste las {MonthlyQuestions} preguntas de este mes. Puedes volver a preguntarme desde el " +
               $"{renewsOn.Day} de {SpendingAnalysis.MonthNames[renewsOn.Month - 1]}.";
    }
}

/// <param name="Remaining">Preguntas que le quedan en el mes después de esta.</param>
public record AnalystQuestion(AnalystDepth Depth, int Remaining);
