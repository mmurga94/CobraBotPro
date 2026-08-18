namespace CobraBotPro.Application.Services;

public record GmailWatchResult(long HistoryId, DateTime Expiration);

public record GmailProfile(string EmailAddress, long HistoryId);

public record GmailMessage(string Id, string From, string Subject, string Body, DateTime ReceivedAt);

/// <summary>
/// Ids de mensajes nuevos desde un historyId. <paramref name="HistoryExpired"/> indica que Gmail
/// ya no conserva ese punto de partida y hay que caer al listado por query.
/// </summary>
public record GmailHistoryResult(IReadOnlyList<string> MessageIds, long? LatestHistoryId, bool HistoryExpired);

public interface IGmailApiService
{
    Task<GmailWatchResult> WatchAsync(string accessToken, CancellationToken cancellationToken = default);

    Task StopAsync(string accessToken, CancellationToken cancellationToken = default);

    Task<GmailHistoryResult> ListHistoryAsync(string accessToken, long startHistoryId, CancellationToken cancellationToken = default);

    /// <summary>
    /// Últimos correos de los remitentes bancarios configurados. Es el plan B cuando el historyId
    /// guardado ya no le sirve a Gmail.
    /// </summary>
    Task<IReadOnlyList<string>> ListBankSenderMessageIdsAsync(string accessToken, CancellationToken cancellationToken = default);

    Task<GmailMessage?> GetMessageAsync(string accessToken, string messageId, CancellationToken cancellationToken = default);

    Task<GmailProfile> GetProfileAsync(string accessToken, CancellationToken cancellationToken = default);
}
