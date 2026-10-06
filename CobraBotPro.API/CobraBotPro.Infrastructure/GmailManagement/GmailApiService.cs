using System.Net;
using CobraBotPro.Application.Services;
using Google;
using Google.Apis.Auth.OAuth2;
using Google.Apis.Gmail.v1;
using Google.Apis.Gmail.v1.Data;
using Google.Apis.Services;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace CobraBotPro.Infrastructure.GmailManagement;

internal class GmailApiService(IConfiguration configuration, ILogger<GmailApiService> logger) : IGmailApiService
{
    private const string Me = "me";

    // Remitentes reales de los correos de notificación. Solo se usa como plan B cuando el
    // historyId guardado quedó viejo para Gmail y hay que recuperar por listado.
    private const string DefaultBankSendersQuery =
        "from:(notificacionesbcp.com.pe OR viabcp.com OR netinterbank.com.pe OR bbva.com.pe OR yape.pe OR dinersenlinea.pe) newer_than:7d";

    private readonly string pubSubTopic = configuration["Google:PubSubTopic"] is { } topic && !string.IsNullOrWhiteSpace(topic)
        ? topic
        : throw new InvalidOperationException("Google:PubSubTopic no configurado");

    // Etiqueta opcional: si el usuario filtra los correos del banco a una etiqueta propia,
    // el watch se acota a ella y el webhook deja de dispararse con todo el inbox.
    private readonly string watchLabel = configuration["Google:WatchLabelId"] is { } label && !string.IsNullOrWhiteSpace(label)
        ? label
        : "INBOX";

    private readonly string bankSendersQuery = configuration["Google:BankSendersQuery"] is { } q && !string.IsNullOrWhiteSpace(q)
        ? q
        : DefaultBankSendersQuery;

    public async Task<GmailWatchResult> WatchAsync(string accessToken, CancellationToken cancellationToken = default)
    {
        using var service = CreateService(accessToken);

        var response = await service.Users.Watch(new WatchRequest
        {
            TopicName = pubSubTopic,
            LabelIds = [watchLabel],
            LabelFilterBehavior = "include",
        }, Me).ExecuteAsync(cancellationToken);

        var expiration = response.Expiration.HasValue
            ? DateTimeOffset.FromUnixTimeMilliseconds(response.Expiration.Value).UtcDateTime
            : DateTime.UtcNow.AddDays(7);

        return new GmailWatchResult((long)(response.HistoryId ?? 0), expiration);
    }

    public async Task StopAsync(string accessToken, CancellationToken cancellationToken = default)
    {
        using var service = CreateService(accessToken);
        await service.Users.Stop(Me).ExecuteAsync(cancellationToken);
    }

    public async Task<GmailProfile> GetProfileAsync(string accessToken, CancellationToken cancellationToken = default)
    {
        using var service = CreateService(accessToken);
        var profile = await service.Users.GetProfile(Me).ExecuteAsync(cancellationToken);
        return new GmailProfile(profile.EmailAddress, (long)(profile.HistoryId ?? 0));
    }

    public async Task<GmailHistoryResult> ListHistoryAsync(string accessToken, long startHistoryId, CancellationToken cancellationToken = default)
    {
        using var service = CreateService(accessToken);

        var messageIds = new List<string>();
        long? latestHistoryId = null;
        string? pageToken = null;

        do
        {
            var request = service.Users.History.List(Me);
            request.StartHistoryId = (ulong)startHistoryId;
            request.HistoryTypes = UsersResource.HistoryResource.ListRequest.HistoryTypesEnum.MessageAdded;
            request.LabelId = watchLabel;
            request.PageToken = pageToken;

            ListHistoryResponse response;
            try
            {
                response = await request.ExecuteAsync(cancellationToken);
            }
            catch (GoogleApiException ex) when (ex.HttpStatusCode == HttpStatusCode.NotFound)
            {
                // Gmail ya no conserva ese historyId (más de ~7 días sin procesar).
                logger.LogWarning("historyId {HistoryId} demasiado antiguo para Gmail; se usará el listado por query.", startHistoryId);
                return new GmailHistoryResult([], null, HistoryExpired: true);
            }

            latestHistoryId = (long?)response.HistoryId ?? latestHistoryId;

            foreach (var added in response.History?.SelectMany(h => h.MessagesAdded ?? []) ?? [])
            {
                if (added.Message?.Id is { Length: > 0 } id)
                    messageIds.Add(id);
            }

            pageToken = response.NextPageToken;
        }
        while (!string.IsNullOrEmpty(pageToken));

        return new GmailHistoryResult(messageIds.Distinct().ToList(), latestHistoryId, HistoryExpired: false);
    }

    public async Task<IReadOnlyList<string>> ListBankSenderMessageIdsAsync(string accessToken, CancellationToken cancellationToken = default)
    {
        using var service = CreateService(accessToken);

        var request = service.Users.Messages.List(Me);
        request.Q = bankSendersQuery;
        request.MaxResults = 50;

        var response = await request.ExecuteAsync(cancellationToken);
        return response.Messages?.Select(m => m.Id).ToList() ?? [];
    }

    public async Task<EmailMessage?> GetMessageAsync(string accessToken, string messageId, CancellationToken cancellationToken = default)
    {
        using var service = CreateService(accessToken);

        var request = service.Users.Messages.Get(Me, messageId);
        request.Format = UsersResource.MessagesResource.GetRequest.FormatEnum.Full;

        Message message;
        try
        {
            message = await request.ExecuteAsync(cancellationToken);
        }
        catch (GoogleApiException ex) when (ex.HttpStatusCode == HttpStatusCode.NotFound)
        {
            return null;
        }

        var headers = message.Payload?.Headers ?? [];
        var from = HeaderValue(headers, "From");
        var subject = HeaderValue(headers, "Subject");
        var body = EmailBodyExtractor.Extract(message.Payload);

        var receivedAt = message.InternalDate.HasValue
            ? DateTimeOffset.FromUnixTimeMilliseconds(message.InternalDate.Value).UtcDateTime
            : DateTime.UtcNow;

        return new EmailMessage(message.Id, from, subject, body, receivedAt);
    }

    private static string HeaderValue(IList<MessagePartHeader> headers, string name)
        => headers.FirstOrDefault(h => string.Equals(h.Name, name, StringComparison.OrdinalIgnoreCase))?.Value ?? string.Empty;

    private static GmailService CreateService(string accessToken)
        => new(new BaseClientService.Initializer
        {
            HttpClientInitializer = GoogleCredential.FromAccessToken(accessToken),
            ApplicationName = "Cerdito",
        });
}
