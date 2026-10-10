using CobraBotPro.Domain.Common;

namespace CobraBotPro.Domain.Entities;

public class GmailConnection : IHasUserId
{
    private GmailConnection() { }

    public int Id { get; private set; }

    public Guid UserId { get; set; }

    public string EmailAddress { get; private set; } = string.Empty;

    public string EncryptedRefreshToken { get; private set; } = string.Empty;

    /// <summary>
    /// Último historyId procesado de Gmail. Es el punto de partida de history.list.
    /// </summary>
    public long LastHistoryId { get; private set; }

    /// <summary>
    /// Expiración del users.watch. Gmail lo caduca a los 7 días, hay que renovarlo antes.
    /// </summary>
    public DateTime? WatchExpiration { get; private set; }

    /// <summary>
    /// Se apaga cuando Google revoca el refresh token (invalid_grant) o el usuario desconecta.
    /// </summary>
    public bool IsActive { get; private set; } = true;

    /// <summary>
    /// True cuando Google rechazó el refresh token y hace falta que el usuario vuelva a dar consentimiento.
    /// </summary>
    public bool NeedsReconnect { get; private set; }

    public DateTime ConnectedAt { get; private set; }

    public static GmailConnection Create(string emailAddress, string encryptedRefreshToken)
        => new()
        {
            EmailAddress = emailAddress,
            EncryptedRefreshToken = encryptedRefreshToken,
            ConnectedAt = DateTime.UtcNow,
            IsActive = true,
        };

    public void Reconnect(string emailAddress, string encryptedRefreshToken)
    {
        EmailAddress = emailAddress;
        EncryptedRefreshToken = encryptedRefreshToken;
        ConnectedAt = DateTime.UtcNow;
        IsActive = true;
        NeedsReconnect = false;
    }

    public void UpdateHistoryId(long historyId) => LastHistoryId = historyId;

    public void UpdateWatch(long historyId, DateTime expiration)
    {
        LastHistoryId = historyId;
        WatchExpiration = expiration;
    }

    public void MarkNeedsReconnect() => NeedsReconnect = true;

    /// <summary>Sin el token no queda forma de leer el correo del usuario.</summary>
    public void Deactivate()
    {
        IsActive = false;
        WatchExpiration = null;
        EncryptedRefreshToken = string.Empty;
    }
}
