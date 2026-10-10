using CobraBotPro.Domain.Common;

namespace CobraBotPro.Domain.Entities;

public class UserUsage : IHasUserId
{
    public int Id { get; set; }

    public Guid UserId { get; set; }

    public int MonthlyVoiceMessageCount { get; set; }

    /// <summary>Preguntas al Analista IA en el mes (la app mobile).</summary>
    public int MonthlyAnalystQuestionCount { get; set; }

    public DateTime LastResetDate { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime UpdatedAt { get; set; }

    public bool ShouldResetThisMonth()
    {
        var now = DateTime.UtcNow;
        var lastReset = LastResetDate;

        return now.Year > lastReset.Year ||
               (now.Year == lastReset.Year && now.Month > lastReset.Month);
    }

    public void ResetForNewMonth()
    {
        MonthlyVoiceMessageCount = 0;
        MonthlyAnalystQuestionCount = 0;
        LastResetDate = DateTime.UtcNow;
        UpdatedAt = DateTime.UtcNow;
    }

    public void IncrementVoiceMessageCount()
    {
        MonthlyVoiceMessageCount++;
        UpdatedAt = DateTime.UtcNow;
    }

    public void IncrementAnalystQuestionCount()
    {
        MonthlyAnalystQuestionCount++;
        UpdatedAt = DateTime.UtcNow;
    }
}
