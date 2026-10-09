using System.Net;
using System.Text;
using System.Text.Json;
using CobraBotPro.Application.Services;
using CobraBotPro.Infrastructure.OutlookManagement;
using FluentAssertions;
using Microsoft.Extensions.Configuration;

namespace CobraBotPro.Application.Tests.OutlookServices;

/// <summary>
/// Lo que mandamos a Microsoft (login y Graph) y cómo leemos lo que responde, contra respuestas grabadas.
/// </summary>
public class MicrosoftGraphServicesTests
{
    private readonly StubHttpHandler http = new();

    private readonly IConfiguration configuration = new ConfigurationBuilder()
        .AddInMemoryCollection(new Dictionary<string, string?>
        {
            ["Microsoft:ClientId"] = "client-id",
            ["Microsoft:ClientSecret"] = "client-secret",
            ["Microsoft:RedirectUri"] = "https://api.ejemplo.com/api/outlook/connect/callback",
            ["Microsoft:NotificationUrl"] = "https://api.ejemplo.com/api/webhooks/outlook",
            ["Microsoft:LifecycleNotificationUrl"] = "https://api.ejemplo.com/api/webhooks/outlook/lifecycle",
            ["Microsoft:WebhookClientState"] = "secreto-de-cerdito",
        })
        .Build();

    [Fact]
    public void ConsentUrl_AsksForOfflineMailAccessAndLetsTheUserPickTheAccount()
    {
        var url = new MicrosoftOAuthService(new HttpClient(http), configuration).BuildConsentUrl("state-firmado");

        url.Should().StartWith("https://login.microsoftonline.com/common/oauth2/v2.0/authorize?");
        var query = Query(url);
        query["scope"].Should().Be("offline_access Mail.Read User.Read");
        query["prompt"].Should().Be("select_account");
        query["state"].Should().Be("state-firmado");
        query["redirect_uri"].Should().Be("https://api.ejemplo.com/api/outlook/connect/callback");
    }

    [Fact]
    public async Task Refresh_ReturnsTheRefreshTokenThatReplacesTheOldOne()
    {
        http.Respond(HttpStatusCode.OK, """{ "access_token": "access-2", "refresh_token": "refresh-2", "expires_in": 3600 }""");

        var tokens = await new MicrosoftOAuthService(new HttpClient(http), configuration).RefreshAsync("refresh-1");

        tokens.Should().Be(new MicrosoftTokenResult("access-2", "refresh-2"));
        var form = Query("?" + http.Requests.Single().Body);
        form["grant_type"].Should().Be("refresh_token");
        form["refresh_token"].Should().Be("refresh-1");
    }

    [Fact]
    public async Task RevokedRefreshToken_AsksTheUserToReconnect()
    {
        http.Respond(HttpStatusCode.BadRequest, """{ "error": "invalid_grant", "error_description": "AADSTS70000: ..." }""");

        var refresh = () => new MicrosoftOAuthService(new HttpClient(http), configuration).RefreshAsync("refresh-1");

        await refresh.Should().ThrowAsync<MicrosoftRefreshTokenRevokedException>();
    }

    [Fact]
    public async Task ExpiredClientSecret_IsNotBlamedOnTheUser()
    {
        http.Respond(HttpStatusCode.Unauthorized, """{ "error": "invalid_client", "error_description": "AADSTS7000222: ..." }""");

        var refresh = () => new MicrosoftOAuthService(new HttpClient(http), configuration).RefreshAsync("refresh-1");

        (await refresh.Should().ThrowAsync<HttpRequestException>()).Which.Should().NotBeOfType<MicrosoftRefreshTokenRevokedException>();
    }

    [Fact]
    public async Task Subscription_ListensToEveryFolderWithOurClientStateAndStableIds()
    {
        http.Respond(HttpStatusCode.Created, """{ "id": "sub-1", "expirationDateTime": "2026-10-16T12:00:00Z" }""");

        var subscription = await MailService().CreateSubscriptionAsync("access-token");

        subscription.Should().Be(new OutlookSubscription("sub-1", new DateTime(2026, 10, 16, 12, 0, 0, DateTimeKind.Utc)));

        var request = http.Requests.Single();
        request.Method.Should().Be(HttpMethod.Post);
        request.Url.Should().Be("https://graph.microsoft.com/v1.0/subscriptions");
        request.Authorization.Should().Be("Bearer access-token");
        request.Prefer.Should().Be("IdType=\"ImmutableId\"");

        var body = JsonDocument.Parse(request.Body!).RootElement;
        body.GetProperty("resource").GetString().Should().Be("me/messages");
        body.GetProperty("changeType").GetString().Should().Be("created");
        body.GetProperty("clientState").GetString().Should().Be("secreto-de-cerdito");
        body.GetProperty("notificationUrl").GetString().Should().Be("https://api.ejemplo.com/api/webhooks/outlook");
        body.GetProperty("lifecycleNotificationUrl").GetString().Should().Be("https://api.ejemplo.com/api/webhooks/outlook/lifecycle");
        // Graph rechaza más de 10.080 minutos.
        body.GetProperty("expirationDateTime").GetDateTime().Should().BeBefore(DateTime.UtcNow.AddMinutes(10_080));
    }

    [Fact]
    public async Task Renewing_ASubscriptionThatGraphAlreadyDeleted_ReturnsNothing()
    {
        http.Respond(HttpStatusCode.NotFound, """{ "error": { "code": "ResourceNotFound" } }""");

        var subscription = await MailService().RenewSubscriptionAsync("access-token", "sub-1");

        subscription.Should().BeNull();
        http.Requests.Single().Method.Should().Be(HttpMethod.Patch);
        http.Requests.Single().Url.Should().Be("https://graph.microsoft.com/v1.0/subscriptions/sub-1");
    }

    [Fact]
    public async Task Header_HasTheSenderAndTheMessageIdWithoutBrackets()
    {
        http.Respond(HttpStatusCode.OK, """
            {
              "id": "m1",
              "from": { "emailAddress": { "name": "Servicio de Notificaciones BCP", "address": "notificaciones@notificacionesbcp.com.pe" } },
              "internetMessageId": "<abc@bcp>"
            }
            """);

        var header = await MailService().GetMessageHeaderAsync("access-token", "m1");

        header.Should().Be(new OutlookMessageHeader(
            "m1", "Servicio de Notificaciones BCP <notificaciones@notificacionesbcp.com.pe>", "abc@bcp"));
        Uri.UnescapeDataString(http.Requests.Single().Url).Should().Be(
            "https://graph.microsoft.com/v1.0/me/messages/m1?$select=id,from,internetMessageId");
    }

    [Fact]
    public async Task Draft_HasNoSender()
    {
        http.Respond(HttpStatusCode.OK, """{ "id": "m1", "from": null, "internetMessageId": "<borrador@outlook>" }""");

        var header = await MailService().GetMessageHeaderAsync("access-token", "m1");

        header!.From.Should().BeEmpty();
    }

    [Fact]
    public async Task DeletedEmail_HasNoHeader()
    {
        http.Respond(HttpStatusCode.NotFound, """{ "error": { "code": "ErrorItemNotFound" } }""");

        (await MailService().GetMessageHeaderAsync("access-token", "m1")).Should().BeNull();
    }

    [Fact]
    public async Task Listing_FiltersByReceivedDateAndFollowsEveryPage()
    {
        http.Respond(HttpStatusCode.OK, """
            {
              "value": [{ "id": "m1", "from": { "emailAddress": { "address": "a@yape.pe" } }, "internetMessageId": "<1@yape.pe>" }],
              "@odata.nextLink": "https://graph.microsoft.com/v1.0/me/messages?$skip=100"
            }
            """);
        http.Respond(HttpStatusCode.OK, """
            { "value": [{ "id": "m2", "from": { "emailAddress": { "address": "b@yape.pe" } }, "internetMessageId": "<2@yape.pe>" }] }
            """);

        var headers = await MailService().ListMessagesReceivedSinceAsync("access-token", new DateTime(2026, 10, 9, 10, 0, 0, DateTimeKind.Utc));

        headers.Select(h => h.Id).Should().Equal("m1", "m2");
        Query(http.Requests[0].Url)["$filter"].Should().Be("receivedDateTime ge 2026-10-09T10:00:00Z");
        http.Requests[1].Url.Should().Be("https://graph.microsoft.com/v1.0/me/messages?$skip=100");
    }

    [Fact]
    public async Task Email_IsReadFromItsMimeLikeAForwardedOne()
    {
        http.Respond(HttpStatusCode.OK,
            "From: Yape <notificaciones@yape.pe>\r\nSubject: Yapeaste\r\nMessage-ID: <y1@yape.pe>\r\nDate: Fri, 09 Oct 2026 10:00:00 -0500\r\n\r\nYapeaste S/ 20.00\r\n",
            "message/rfc822");

        var message = await MailService().GetMessageAsync("access-token", "m1");

        message!.Id.Should().Be("y1@yape.pe");
        message.Subject.Should().Be("Yapeaste");
        message.Body.Should().Be("Yapeaste S/ 20.00");
        message.ReceivedAt.Should().Be(new DateTime(2026, 10, 9, 15, 0, 0, DateTimeKind.Utc));
        http.Requests.Single().Url.Should().Be("https://graph.microsoft.com/v1.0/me/messages/m1/$value");
    }

    private OutlookMailService MailService() => new(new HttpClient(http), configuration);

    private static Dictionary<string, string> Query(string url)
        => url[(url.IndexOf('?') + 1)..]
            .Split('&')
            .Select(pair => pair.Split('=', 2))
            .ToDictionary(kv => Uri.UnescapeDataString(kv[0]), kv => Uri.UnescapeDataString(kv[1].Replace('+', ' ')));

    private record RecordedRequest(HttpMethod Method, string Url, string? Authorization, string? Prefer, string? Body);

    private class StubHttpHandler : HttpMessageHandler
    {
        private readonly Queue<HttpResponseMessage> responses = new();

        public List<RecordedRequest> Requests { get; } = [];

        public void Respond(HttpStatusCode status, string body, string mediaType = "application/json")
            => responses.Enqueue(new HttpResponseMessage(status) { Content = new StringContent(body, Encoding.UTF8, mediaType) });

        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            Requests.Add(new RecordedRequest(
                request.Method,
                request.RequestUri!.AbsoluteUri,
                request.Headers.Authorization?.ToString(),
                request.Headers.TryGetValues("Prefer", out var prefer) ? string.Join(", ", prefer) : null,
                request.Content is null ? null : await request.Content.ReadAsStringAsync(cancellationToken)));

            return responses.Dequeue();
        }
    }
}
