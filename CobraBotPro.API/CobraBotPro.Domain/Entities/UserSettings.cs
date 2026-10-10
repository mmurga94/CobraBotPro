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

    public static UserSettings CreateDefault() => new();

    /// <summary>Aceptar de nuevo conserva la fecha de la primera vez.</summary>
    public void SetAiConsent(bool accepted, DateTime now) => AiConsentAt = accepted ? AiConsentAt ?? now : null;

    public void UpdateLocalCurrency(Currency currency) => LocalCurrency = currency;

    public void SetInitialSavings(decimal amount, DateTime startDate)
    {
        InitialSavings = amount;
        SavingsStartDate = startDate;
    }
}
