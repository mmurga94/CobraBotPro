using CobraBotPro.Domain.Common;

namespace CobraBotPro.Domain.Entities;

/// <summary>
/// Cuenta de Outlook (Hotmail, Outlook.com, Live o Microsoft 365) conectada por OAuth. Mientras la
/// suscripción de Microsoft Graph siga viva, Graph avisa a nuestro webhook de cada correo nuevo. La renueva
/// el servidor: el usuario conecta una sola vez.
/// </summary>
public class OutlookConnection : IHasUserId
{
    private OutlookConnection() { }

    public int Id { get; private set; }

    public Guid UserId { get; set; }

    public string EmailAddress { get; private set; } = string.Empty;

    /// <summary>
    /// Microsoft entrega uno nuevo cada vez que se usa y cada uno vence a los 90 días: hay que guardar
    /// siempre el último, o el usuario tiene que volver a conectar.
    /// </summary>
    public string EncryptedRefreshToken { get; private set; } = string.Empty;

    /// <summary>Suscripción de Graph a los correos nuevos. Cada notificación del webhook trae su id.</summary>
    public string? SubscriptionId { get; private set; }

    /// <summary>Graph caduca la suscripción a los 7 días como máximo: hay que renovarla antes.</summary>
    public DateTime? SubscriptionExpiration { get; private set; }

    /// <summary>
    /// Hasta dónde se revisó el buzón en la última recuperación de correos perdidos (notificaciones que
    /// Graph no entregó o que se perdieron en un reinicio). La siguiente empieza acá.
    /// </summary>
    public DateTime LastSyncedAt { get; private set; }

    /// <summary>Se apaga cuando el usuario desconecta la cuenta.</summary>
    public bool IsActive { get; private set; } = true;

    /// <summary>
    /// True cuando Microsoft rechazó el refresh token y hace falta que el usuario vuelva a dar consentimiento.
    /// </summary>
    public bool NeedsReconnect { get; private set; }

    public DateTime ConnectedAt { get; private set; }

    /// <summary>
    /// Lo anterior a conectar se ignora a propósito: no queremos importar meses de correos viejos.
    /// </summary>
    public static OutlookConnection Create(string emailAddress, string encryptedRefreshToken)
        => new()
        {
            EmailAddress = emailAddress,
            EncryptedRefreshToken = encryptedRefreshToken,
            ConnectedAt = DateTime.UtcNow,
            LastSyncedAt = DateTime.UtcNow,
            IsActive = true,
        };

    /// <summary>
    /// Si se había perdido el acceso, la próxima recuperación trae lo que llegó mientras tanto. Si el usuario
    /// la había desconectado, se empieza de cero como al conectar por primera vez.
    /// </summary>
    public void Reconnect(string emailAddress, string encryptedRefreshToken)
    {
        if (!IsActive) LastSyncedAt = DateTime.UtcNow;

        EmailAddress = emailAddress;
        EncryptedRefreshToken = encryptedRefreshToken;
        ConnectedAt = DateTime.UtcNow;
        IsActive = true;
        NeedsReconnect = false;
    }

    public void RotateRefreshToken(string encryptedRefreshToken) => EncryptedRefreshToken = encryptedRefreshToken;

    public void UpdateSubscription(string subscriptionId, DateTime expiration)
    {
        SubscriptionId = subscriptionId;
        SubscriptionExpiration = expiration;
    }

    /// <summary>Graph borró la suscripción: la próxima sincronización crea otra.</summary>
    public void ClearSubscription()
    {
        SubscriptionId = null;
        SubscriptionExpiration = null;
    }

    public void MarkSynced(DateTime until) => LastSyncedAt = until;

    public void MarkNeedsReconnect() => NeedsReconnect = true;

    /// <summary>Sin el token no queda forma de leer el correo del usuario.</summary>
    public void Deactivate()
    {
        IsActive = false;
        NeedsReconnect = false;
        EncryptedRefreshToken = string.Empty;
        ClearSubscription();
    }
}
