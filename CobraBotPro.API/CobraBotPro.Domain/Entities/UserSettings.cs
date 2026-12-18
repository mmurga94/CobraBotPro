using CobraBotPro.Domain.Common;
using CobraBotPro.Domain.Enums;

namespace CobraBotPro.Domain.Entities;

public class UserSettings : IHasUserId
{
    private UserSettings() { }

    public int Id { get; private set; }
    public Guid UserId { get; set; }
    public Currency LocalCurrency { get; private set; } = Currency.PEN;

    /// <summary>
    /// Lo que el usuario tenía ahorrado al empezar a contar, en moneda local. Desde
    /// <see cref="SavingsStartDate"/> (incluida) el ahorro total suma sus ingresos y resta sus gastos.
    /// Null si nunca lo configuró.
    /// </summary>
    public decimal? InitialSavings { get; private set; }

    public DateTime? SavingsStartDate { get; private set; }

    /// <summary>
    /// Cuándo aceptó que sus datos vayan a la IA (OpenAI): el Analista IA, "¿Puedo gastar?", las fotos que
    /// importa y los correos del banco que las plantillas no reconocen. Null si no aceptó o lo quitó.
    /// </summary>
    public DateTime? AiConsentAt { get; private set; }

    /// <summary>
    /// La alarma de consumos pendientes: desde <see cref="PendingAlarmTime"/> (hora del teléfono) y hasta la
    /// medianoche, si hay consumos sin revisar, suena cada 10 minutos. Se prende en Configuración.
    /// </summary>
    public bool PendingAlarmEnabled { get; private set; }

    public TimeOnly PendingAlarmTime { get; private set; } = DefaultPendingAlarmTime;

    /// <summary>Zona horaria del teléfono (IANA, como "America/Lima"): la alarma suena a su hora local.</summary>
    public string TimeZone { get; private set; } = DefaultTimeZone;

    /// <summary>El día (local) en que tocó "Apagar por hoy": ese día no vuelve a sonar.</summary>
    public DateOnly? PendingAlarmOffOn { get; private set; }

    /// <summary>La última vez que sonó (UTC). Se repite cada 10 minutos.</summary>
    public DateTime? PendingAlarmLastRungAt { get; private set; }

    /// <summary>
    /// El día (local) en que un iPhone con alarma propia se la saltó porque poco antes vio todo en cero. Si igual
    /// hay pendientes a la hora de la alarma (llegó uno después), el servidor le manda un aviso.
    /// </summary>
    public DateOnly? PendingAlarmSkippedOn { get; private set; }

    public static readonly TimeOnly DefaultPendingAlarmTime = new(22, 0);
    public const string DefaultTimeZone = "America/Lima";

    public static UserSettings CreateDefault() => new();

    /// <summary>Prenderla de nuevo desde Configuración la vuelve a dejar sonar hoy, aunque la haya apagado por hoy.</summary>
    public void SetPendingAlarm(bool enabled, TimeOnly time, string timeZone)
    {
        if (enabled && !PendingAlarmEnabled) PendingAlarmOffOn = null;
        PendingAlarmEnabled = enabled;
        PendingAlarmTime = time;
        TimeZone = timeZone;
    }

    public void TurnOffPendingAlarmOn(DateOnly day) => PendingAlarmOffOn = day;

    public void SetPendingAlarmSkipped(DateOnly day, bool skipped)
    {
        if (skipped) PendingAlarmSkippedOn = day;
        else if (PendingAlarmSkippedOn == day) PendingAlarmSkippedOn = null;
    }

    public void MarkPendingAlarmRung(DateTime utcNow) => PendingAlarmLastRungAt = utcNow;

    /// <summary>Aceptar de nuevo conserva la fecha de la primera vez.</summary>
    public void SetAiConsent(bool accepted, DateTime now) => AiConsentAt = accepted ? AiConsentAt ?? now : null;

    public void UpdateLocalCurrency(Currency currency) => LocalCurrency = currency;

    public void SetInitialSavings(decimal amount, DateTime startDate)
    {
        InitialSavings = amount;
        SavingsStartDate = startDate;
    }
}
