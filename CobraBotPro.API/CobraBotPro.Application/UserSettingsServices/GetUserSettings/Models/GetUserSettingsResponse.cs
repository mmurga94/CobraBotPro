namespace CobraBotPro.Application.UserSettingsServices.GetUserSettings.Models;

public class GetUserSettingsResponse
{
    public string LocalCurrency { get; init; } = "PEN";

    /// <summary>Cuándo aceptó que sus datos vayan a la IA. Null si no aceptó: la app le pide permiso antes de usarla.</summary>
    public DateTime? AiConsentAt { get; init; }
}
