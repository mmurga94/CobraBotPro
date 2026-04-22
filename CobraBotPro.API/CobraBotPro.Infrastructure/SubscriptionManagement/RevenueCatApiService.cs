using System.Net;
using System.Net.Http.Headers;
using System.Text.Json;
using CobraBotPro.Application.Services;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace CobraBotPro.Infrastructure.SubscriptionManagement;

public class RevenueCatApiService(
    HttpClient httpClient,
    IConfiguration configuration,
    ILogger<RevenueCatApiService> logger) : IRevenueCatApiService
{
    private const string BaseUrl = "https://api.revenuecat.com/v1";

    public string EntitlementIdentifier =>
        configuration["RevenueCat:EntitlementIdentifier"]
        ?? throw new InvalidOperationException("RevenueCat:EntitlementIdentifier no está configurado");

    public async Task<RevenueCatSubscriberInfo?> GetSubscriberEntitlementAsync(
        Guid userId,
        CancellationToken cancellationToken = default)
    {
        var apiKey = configuration["RevenueCat:SecretApiKey"];
        if (string.IsNullOrEmpty(apiKey))
        {
            logger.LogError("La clave API secreta de RevenueCat no está configurada");
            throw new InvalidOperationException("La clave API secreta de RevenueCat no está configurada");
        }

        var entitlementIdentifier = EntitlementIdentifier;
        var appUserId = userId.ToString();

        var request = new HttpRequestMessage(HttpMethod.Get, $"{BaseUrl}/subscribers/{Uri.EscapeDataString(appUserId)}");
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", apiKey);
        request.Headers.Accept.Add(new MediaTypeWithQualityHeaderValue("application/json"));

        using var response = await httpClient.SendAsync(request, cancellationToken);

        if (response.StatusCode == HttpStatusCode.NotFound)
        {
            return null;
        }

        if (!response.IsSuccessStatusCode)
        {
            var errorBody = await response.Content.ReadAsStringAsync(cancellationToken);
            logger.LogError("RevenueCat API error {Status} for user {UserId}: {Body}", response.StatusCode, userId, errorBody);
            throw new InvalidOperationException($"RevenueCat API returned {response.StatusCode}");
        }

        await using var stream = await response.Content.ReadAsStreamAsync(cancellationToken);
        using var doc = await JsonDocument.ParseAsync(stream, cancellationToken: cancellationToken);

        if (!doc.RootElement.TryGetProperty("subscriber", out var subscriber))
        {
            return null;
        }

        var resolvedAppUserId = subscriber.TryGetProperty("original_app_user_id", out var origIdEl) && origIdEl.ValueKind == JsonValueKind.String
            ? origIdEl.GetString() ?? appUserId
            : appUserId;

        if (!subscriber.TryGetProperty("entitlements", out var entitlements) || entitlements.ValueKind != JsonValueKind.Object)
        {
            return new RevenueCatSubscriberInfo(resolvedAppUserId, entitlementIdentifier, false, null, null, null, null);
        }

        if (!entitlements.TryGetProperty(entitlementIdentifier, out var ent) || ent.ValueKind != JsonValueKind.Object)
        {
            return new RevenueCatSubscriberInfo(resolvedAppUserId, entitlementIdentifier, false, null, null, null, null);
        }

        var expiresAt = ParseDateTime(ent, "expires_date");
        var purchaseDate = ParseDateTime(ent, "purchase_date");
        var productIdentifier = ent.TryGetProperty("product_identifier", out var pidEl) && pidEl.ValueKind == JsonValueKind.String
            ? pidEl.GetString()
            : null;

        var isActive = expiresAt == null || expiresAt > DateTime.UtcNow;

        string? store = null;
        if (productIdentifier != null
            && subscriber.TryGetProperty("subscriptions", out var subs)
            && subs.ValueKind == JsonValueKind.Object
            && subs.TryGetProperty(productIdentifier, out var subEntry)
            && subEntry.ValueKind == JsonValueKind.Object
            && subEntry.TryGetProperty("store", out var storeEl)
            && storeEl.ValueKind == JsonValueKind.String)
        {
            store = storeEl.GetString();
        }

        return new RevenueCatSubscriberInfo(
            resolvedAppUserId,
            entitlementIdentifier,
            isActive,
            expiresAt,
            purchaseDate,
            productIdentifier,
            store);
    }

    private static DateTime? ParseDateTime(JsonElement parent, string property)
    {
        if (!parent.TryGetProperty(property, out var el) || el.ValueKind != JsonValueKind.String)
        {
            return null;
        }

        if (DateTime.TryParse(el.GetString(), null, System.Globalization.DateTimeStyles.AdjustToUniversal | System.Globalization.DateTimeStyles.AssumeUniversal, out var parsed))
        {
            return DateTime.SpecifyKind(parsed, DateTimeKind.Utc);
        }

        return null;
    }
}
