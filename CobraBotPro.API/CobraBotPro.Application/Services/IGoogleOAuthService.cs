namespace CobraBotPro.Application.Services;

/// <summary>
/// Resultado del canje del código de autorización de Google.
/// </summary>
public record GoogleTokenResult(string RefreshToken, string AccessToken);

public interface IGoogleOAuthService
{
    /// <summary>
    /// URL de consentimiento de Google. El <paramref name="state"/> viaja de ida y vuelta y es
    /// lo único que identifica al usuario en el callback (que llega sin JWT).
    /// </summary>
    string BuildConsentUrl(string state);

    Task<GoogleTokenResult> ExchangeCodeAsync(string code, CancellationToken cancellationToken = default);

    /// <summary>
    /// Devuelve un access token fresco a partir del refresh token.
    /// Lanza <see cref="GoogleRefreshTokenRevokedException"/> si Google responde invalid_grant.
    /// </summary>
    Task<string> GetAccessTokenAsync(string refreshToken, CancellationToken cancellationToken = default);
}

/// <summary>
/// Google rechazó el refresh token: el usuario revocó el acceso o (en apps en modo Testing)
/// pasaron los 7 días de vigencia. Hay que pedirle que reconecte.
/// </summary>
public class GoogleRefreshTokenRevokedException(string message) : Exception(message);
