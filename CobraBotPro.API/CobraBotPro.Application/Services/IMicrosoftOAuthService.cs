namespace CobraBotPro.Application.Services;

/// <summary>
/// Tokens de Microsoft. A diferencia de Google, cada canje devuelve un refresh token nuevo: es el que hay
/// que guardar.
/// </summary>
public record MicrosoftTokenResult(string AccessToken, string RefreshToken);

public interface IMicrosoftOAuthService
{
    /// <summary>
    /// URL de consentimiento de Microsoft. El <paramref name="state"/> viaja de ida y vuelta y es lo único
    /// que identifica al usuario en el callback (que llega sin JWT).
    /// </summary>
    string BuildConsentUrl(string state);

    Task<MicrosoftTokenResult> ExchangeCodeAsync(string code, CancellationToken cancellationToken = default);

    /// <summary>
    /// Access token fresco a partir del refresh token, junto con el refresh token que lo reemplaza.
    /// Lanza <see cref="MicrosoftRefreshTokenRevokedException"/> si Microsoft ya no lo acepta.
    /// </summary>
    Task<MicrosoftTokenResult> RefreshAsync(string refreshToken, CancellationToken cancellationToken = default);
}

/// <summary>
/// Microsoft rechazó el refresh token: el usuario quitó el permiso, venció por falta de uso o Microsoft
/// pide volver a iniciar sesión. Hay que pedirle que reconecte.
/// </summary>
public class MicrosoftRefreshTokenRevokedException(string message) : Exception(message);
