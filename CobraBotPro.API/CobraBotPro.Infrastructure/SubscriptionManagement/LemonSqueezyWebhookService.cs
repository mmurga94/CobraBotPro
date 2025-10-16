using System.Text.Json;
using CobraBotPro.Application.Services;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.Enums;
using CobraBotPro.Domain.RepositoryInterfaces;
using Microsoft.Extensions.Logging;

namespace CobraBotPro.Infrastructure.SubscriptionManagement;

public class LemonSqueezyWebhookService(
    ISubscriptionRepository repository,
    ICurrentUserService currentUserService,
    ILogger<LemonSqueezyWebhookService> logger)
{
    public async Task ProcessWebhookAsync(JsonElement payload)
    {
        if (!TryMapSubscriptionEvent(payload, out LemonSqueezySubscriptionEvent subscriptionEvent, out string reason))
        {
            logger.LogWarning("Ignoring Lemon Squeezy webhook: {Reason}", reason);
            return;
        }

        using var scope = currentUserService.BeginUserScope(subscriptionEvent.UserId);

        Subscription subscription = new ()
        {
            UserId = subscriptionEvent.UserId,
            LemonSqueezySubscriptionId = subscriptionEvent.SubscriptionId,
            Status = MapStatus(subscriptionEvent.Status),
            CurrentPeriodEnd = subscriptionEvent.CurrentPeriodEnd?.UtcDateTime
        };

        await repository.UpsertAsync(subscription);

        logger.LogInformation(
            "Processed Lemon Squeezy event {EventName} for user {UserId}. Subscription {SubscriptionId} set to {Status}",
            subscriptionEvent.EventName,
            subscriptionEvent.UserId,
            subscriptionEvent.SubscriptionId,
            subscription.Status);
    }

    private static bool TryMapSubscriptionEvent(
        JsonElement rawPayload,
        out LemonSqueezySubscriptionEvent subscriptionEvent,
        out string reason)
    {
        subscriptionEvent = default!;
        reason = string.Empty;

        LemonSqueezyWebhookDto? payloadDto;
        try
        {
            payloadDto = JsonSerializer.Deserialize<LemonSqueezyWebhookDto>(rawPayload.GetRawText());
        }
        catch (JsonException ex)
        {
            reason = $"Invalid JSON payload: {ex.Message}";
            return false;
        }

        if (payloadDto?.Meta?.EventName is not { Length: > 0 } eventName)
        {
            reason = "Missing meta.event_name";
            return false;
        }

        if (!eventName.StartsWith("subscription_", StringComparison.OrdinalIgnoreCase))
        {
            reason = $"Unsupported event {eventName}";
            return false;
        }

        LemonSqueezyDataDto? data = payloadDto.Data;
        LemonSqueezySubscriptionAttributesDto? attributes = data?.Attributes;
        if (data is null || attributes is null)
        {
            reason = $"Event {eventName} missing data.attributes";
            return false;
        }

        Guid? userId = ResolveUserId(payloadDto.Meta.CustomData, attributes.CustomData);
        if (userId is null)
        {
            reason = $"Event {eventName} missing custom_data.user_id";
            return false;
        }

        if (data.Id is not { Length: > 0 } subscriptionId)
        {
            reason = $"Event {eventName} missing data.id";
            return false;
        }

        if (attributes.Status is not { Length: > 0 } status)
        {
            reason = $"Event {eventName} missing attributes.status";
            return false;
        }

        subscriptionEvent = new LemonSqueezySubscriptionEvent
        {
            EventName = eventName,
            SubscriptionId = subscriptionId,
            Status = status,
            UserId = userId.Value,
            CurrentPeriodEnd = attributes.RenewsAt ?? attributes.EndsAt
        };

        return true;
    }

    private static Guid? ResolveUserId(
        IDictionary<string, string>? metaCustomData,
        IDictionary<string, string>? attributesCustomData)
    {
        var rawUserId = TryGetCustomData(metaCustomData, "user_id")
                         ?? TryGetCustomData(attributesCustomData, "user_id");

        if (Guid.TryParse(rawUserId, out var userId))
        {
            return userId;
        }

        return null;
    }

    private static string? TryGetCustomData(IDictionary<string, string>? customData, string key)
    {
        if (customData is null)
        {
            return null;
        }

        return customData.TryGetValue(key, out var value) ? value : null;
    }

    private static SubscriptionStatus MapStatus(string status) => status.ToLowerInvariant() switch
    {
        "active" => SubscriptionStatus.Active,
        "on_trial" => SubscriptionStatus.OnTrial,
        "cancelled" => SubscriptionStatus.Cancelled,
        "paused" => SubscriptionStatus.Paused,
        "past_due" => SubscriptionStatus.PastDue,
        "expired" => SubscriptionStatus.Expired,
        "unpaid" => SubscriptionStatus.UnPaid,
        _ => SubscriptionStatus.Error
    };
}
