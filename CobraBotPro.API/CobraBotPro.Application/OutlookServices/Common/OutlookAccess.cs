using CobraBotPro.Application.Services;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using Microsoft.Extensions.Logging;

namespace CobraBotPro.Application.OutlookServices.Common;

/// <summary>
/// Access token de la cuenta conectada. Microsoft entrega un refresh token nuevo en cada canje: queda en la
/// conexión y se persiste con el próximo guardado del handler que lo pidió.
/// </summary>
public class OutlookAccess(
    IMicrosoftOAuthService oAuthService,
    ITokenProtector tokenProtector,
    IPushNotificationService pushNotificationService,
    IUnitOfWork unitOfWork,
    ILogger<OutlookAccess> logger)
{
    /// <summary>
    /// Null si Microsoft ya no acepta el refresh token: la conexión queda marcada para reconectar y se le
    /// avisa al usuario una sola vez.
    /// </summary>
    public async Task<string?> GetAccessTokenAsync(OutlookConnection connection, CancellationToken cancellationToken)
    {
        try
        {
            var tokens = await oAuthService.RefreshAsync(tokenProtector.Unprotect(connection.EncryptedRefreshToken), cancellationToken);
            connection.RotateRefreshToken(tokenProtector.Protect(tokens.RefreshToken));
            return tokens.AccessToken;
        }
        catch (Exception ex) when (ex is MicrosoftRefreshTokenRevokedException or TokenUnreadableException)
        {
            // Revocado en Microsoft o ilegible aquí (se perdieron las claves de cifrado): en ambos casos el
            // token no sirve más y solo lo arregla volver a conectar.
            logger.LogWarning(ex, "El refresh token de Outlook dejó de ser válido; hay que reconectar.");
            connection.MarkNeedsReconnect();
            await unitOfWork.SaveChangesAsync();

            await pushNotificationService.SendToCurrentUserAsync(
                "Reconecta tu Outlook",
                "Perdimos el acceso a tu correo. Vuelve a conectarlo para seguir registrando tus consumos.",
                new { action = "reconnect-outlook" },
                cancellationToken: cancellationToken);

            return null;
        }
    }
}
