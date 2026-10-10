using System.Globalization;
using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using CobraBotPro.Application.Services;
using CobraBotPro.Infrastructure.EmailForwardingManagement;
using Microsoft.Extensions.Configuration;
using MimeKit;

namespace CobraBotPro.Infrastructure.OutlookManagement;

/// <summary>
/// Microsoft Graph con HttpClient: son pocas llamadas, y el SDK de Graph es pesado y espera manejar él la
/// autenticación, cuando acá el refresh token lo guardamos nosotros.
/// </summary>
internal class OutlookMailService(HttpClient httpClient, IConfiguration configuration) : IOutlookMailService
{
    private const string GraphUrl = "https://graph.microsoft.com/v1.0";

    private const string HeaderFields = "id,from,internetMessageId";

    // Graph acepta hasta 10.080 minutos (7 días) en las suscripciones a correos. Se pide un poco menos para que
    // una diferencia de reloj no la deje por encima del máximo y Graph la rechace.
    private static readonly TimeSpan SubscriptionLifetime = TimeSpan.FromMinutes(10_000);

    // Tope de correos que revisa una recuperación: un buzón con muchísimo correo no la vuelve eterna, y como
    // van del más nuevo al más viejo, lo que queda afuera es lo más antiguo.
    private const int PageSize = 100;
    private const int MaxListedMessages = 1000;

    private readonly string notificationUrl = Required(configuration, "Microsoft:NotificationUrl");

    private readonly string lifecycleNotificationUrl = Required(configuration, "Microsoft:LifecycleNotificationUrl");

    private readonly string clientState = Required(configuration, "Microsoft:WebhookClientState");

    private static string Required(IConfiguration configuration, string key)
        => configuration[key] is { } value && !string.IsNullOrWhiteSpace(value)
            ? value
            : throw new InvalidOperationException($"{key} no configurado");

    public async Task<string> GetEmailAddressAsync(string accessToken, CancellationToken cancellationToken = default)
    {
        using var response = await SendAsync(HttpMethod.Get, "me?$select=mail,userPrincipalName", accessToken, cancellationToken);
        var me = await ReadJsonAsync(response, cancellationToken);

        // En las cuentas personales "mail" suele venir vacío: la dirección está en userPrincipalName.
        return StringOrNull(me, "mail") ?? me.GetProperty("userPrincipalName").GetString()!;
    }

    public async Task<OutlookSubscription> CreateSubscriptionAsync(string accessToken, CancellationToken cancellationToken = default)
    {
        // Graph valida las dos URLs antes de crearla: las llama con un validationToken y espera que se lo
        // devolvamos (ver WebhookController).
        using var response = await SendAsync(HttpMethod.Post, "subscriptions", accessToken, cancellationToken, new
        {
            changeType = "created",
            notificationUrl,
            lifecycleNotificationUrl,
            // Todas las carpetas, no solo la bandeja de entrada: si una regla del usuario lleva los correos del
            // banco a otra carpeta, o caen en no deseados, igual llegan. Del resto solo se mira el remitente.
            resource = "me/messages",
            expirationDateTime = DateTime.UtcNow.Add(SubscriptionLifetime),
            clientState,
        });

        return ReadSubscription(await ReadJsonAsync(response, cancellationToken));
    }

    public async Task<OutlookSubscription?> RenewSubscriptionAsync(string accessToken, string subscriptionId, CancellationToken cancellationToken = default)
    {
        using var response = await SendAsync(HttpMethod.Patch, $"subscriptions/{Uri.EscapeDataString(subscriptionId)}", accessToken, cancellationToken,
            new { expirationDateTime = DateTime.UtcNow.Add(SubscriptionLifetime) });

        if (response.StatusCode == HttpStatusCode.NotFound) return null;

        return ReadSubscription(await ReadJsonAsync(response, cancellationToken));
    }

    public async Task DeleteSubscriptionAsync(string accessToken, string subscriptionId, CancellationToken cancellationToken = default)
    {
        using var response = await SendAsync(HttpMethod.Delete, $"subscriptions/{Uri.EscapeDataString(subscriptionId)}", accessToken, cancellationToken);

        if (response.StatusCode != HttpStatusCode.NotFound)
            await EnsureSuccessAsync(response, cancellationToken);
    }

    public async Task<OutlookMessageHeader?> GetMessageHeaderAsync(string accessToken, string messageId, CancellationToken cancellationToken = default)
    {
        using var response = await SendAsync(HttpMethod.Get, $"me/messages/{Uri.EscapeDataString(messageId)}?$select={HeaderFields}", accessToken, cancellationToken);

        if (response.StatusCode == HttpStatusCode.NotFound) return null;

        return ReadHeader(await ReadJsonAsync(response, cancellationToken));
    }

    public async Task<IReadOnlyList<OutlookMessageHeader>> ListMessagesReceivedSinceAsync(string accessToken, DateTime since, CancellationToken cancellationToken = default)
    {
        var filter = $"receivedDateTime ge {since.ToUniversalTime().ToString("yyyy-MM-dd'T'HH:mm:ss'Z'", CultureInfo.InvariantCulture)}";
        string? url = $"me/messages?$filter={Uri.EscapeDataString(filter)}&$orderby=receivedDateTime desc&$select={HeaderFields}&$top={PageSize}";

        var headers = new List<OutlookMessageHeader>();

        while (url is not null && headers.Count < MaxListedMessages)
        {
            using var response = await SendAsync(HttpMethod.Get, url, accessToken, cancellationToken);
            var page = await ReadJsonAsync(response, cancellationToken);

            headers.AddRange(page.GetProperty("value").EnumerateArray().Select(ReadHeader));
            url = StringOrNull(page, "@odata.nextLink");
        }

        return headers;
    }

    public async Task<EmailMessage?> GetMessageAsync(string accessToken, string messageId, CancellationToken cancellationToken = default)
    {
        using var response = await SendAsync(HttpMethod.Get, $"me/messages/{Uri.EscapeDataString(messageId)}/$value", accessToken, cancellationToken);

        if (response.StatusCode == HttpStatusCode.NotFound) return null;
        await EnsureSuccessAsync(response, cancellationToken);

        // El MIME tal cual llegó del banco: se lee igual que un correo reenviado, con el mismo Message-ID.
        await using var stream = await response.Content.ReadAsStreamAsync(cancellationToken);
        return InboundEmailReader.Read(await MimeMessage.LoadAsync(stream, cancellationToken));
    }

    private async Task<HttpResponseMessage> SendAsync(
        HttpMethod method, string url, string accessToken, CancellationToken cancellationToken, object? body = null)
    {
        // El nextLink de las páginas ya viene absoluto.
        using var request = new HttpRequestMessage(method, url.StartsWith("https://", StringComparison.Ordinal) ? url : $"{GraphUrl}/{url}");
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", accessToken);

        // Ids que no cambian si el correo se mueve de carpeta: una regla del usuario puede moverlo entre la
        // notificación y el momento en que lo bajamos. Pedido al crear la suscripción, también las
        // notificaciones traen estos ids.
        request.Headers.Add("Prefer", "IdType=\"ImmutableId\"");

        if (body is not null) request.Content = JsonContent.Create(body);

        return await httpClient.SendAsync(request, cancellationToken);
    }

    private static async Task<JsonElement> ReadJsonAsync(HttpResponseMessage response, CancellationToken cancellationToken)
    {
        await EnsureSuccessAsync(response, cancellationToken);

        await using var stream = await response.Content.ReadAsStreamAsync(cancellationToken);
        using var document = await JsonDocument.ParseAsync(stream, cancellationToken: cancellationToken);
        return document.RootElement.Clone();
    }

    private static async Task EnsureSuccessAsync(HttpResponseMessage response, CancellationToken cancellationToken)
    {
        if (response.IsSuccessStatusCode) return;

        var body = await response.Content.ReadAsStringAsync(cancellationToken);
        throw new HttpRequestException(
            $"Graph respondió {(int)response.StatusCode} a {response.RequestMessage?.Method} {response.RequestMessage?.RequestUri?.AbsolutePath}: {body}",
            null,
            response.StatusCode);
    }

    private static OutlookSubscription ReadSubscription(JsonElement subscription)
        => new(
            subscription.GetProperty("id").GetString()!,
            subscription.GetProperty("expirationDateTime").GetDateTimeOffset().UtcDateTime);

    private static OutlookMessageHeader ReadHeader(JsonElement message)
    {
        // Los borradores no tienen remitente: "from" llega en null.
        string? name = null, address = null;
        if (message.TryGetProperty("from", out var from) && from.ValueKind == JsonValueKind.Object
            && from.TryGetProperty("emailAddress", out var emailAddress))
        {
            name = StringOrNull(emailAddress, "name");
            address = StringOrNull(emailAddress, "address");
        }

        return new OutlookMessageHeader(
            message.GetProperty("id").GetString()!,
            string.IsNullOrWhiteSpace(name) ? address ?? string.Empty : $"{name} <{address}>",
            StringOrNull(message, "internetMessageId")?.Trim('<', '>'));
    }

    private static string? StringOrNull(JsonElement element, string property)
        => element.TryGetProperty(property, out var value) && value.ValueKind == JsonValueKind.String ? value.GetString() : null;
}
