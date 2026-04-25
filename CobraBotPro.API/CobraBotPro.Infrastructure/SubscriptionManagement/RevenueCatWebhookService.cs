using System.Text.Json;
using CobraBotPro.Application.Services;
using CobraBotPro.Application.SubscriptionServices.SyncRevenueCatSubscription.RequestAndHandler;
using MediatR;
using Microsoft.Extensions.Logging;

namespace CobraBotPro.Infrastructure.SubscriptionManagement;

public class RevenueCatWebhookService(
    IMediator mediator,
    ICurrentUserService currentUserService,
    ILogger<RevenueCatWebhookService> logger)
{
    public async Task ProcessWebhookAsync(JsonElement payload, CancellationToken cancellationToken = default)
    {
        RevenueCatWebhookDto? dto;
        try
        {
            dto = JsonSerializer.Deserialize<RevenueCatWebhookDto>(payload.GetRawText());
        }
        catch (JsonException ex)
        {
            logger.LogWarning(ex, "Invalid JSON payload from RevenueCat webhook.");
            return;
        }

        var ev = dto?.Event;
        if (ev?.Type is not { Length: > 0 } type)
        {
            logger.LogWarning("RevenueCat webhook missing event.type. Event id: {EventId}", ev?.Id);
            return;
        }

        if (string.Equals(type, "TEST", StringComparison.OrdinalIgnoreCase))
        {
            logger.LogInformation("Received TEST event from RevenueCat. Event id: {EventId}", ev.Id);
            return;
        }

        var userIds = ResolveUserIds(ev);
        if (userIds.Count == 0)
        {
            logger.LogWarning(
                "RevenueCat webhook {Type} (event {EventId}) had no resolvable Supabase user id (anonymous or missing).",
                type,
                ev.Id);
            return;
        }

        foreach (var userId in userIds)
        {
            await SyncForUserAsync(userId, type, ev.Id, cancellationToken);
        }
    }

    private async Task SyncForUserAsync(Guid userId, string type, string? eventId, CancellationToken cancellationToken)
    {
        try
        {
            using var scope = currentUserService.BeginUserScope(userId);
            await mediator.Send(new SyncRevenueCatSubscriptionRequest(), cancellationToken);

            logger.LogInformation(
                "Processed RevenueCat {Type} event {EventId} for user {UserId}.",
                type,
                eventId,
                userId);
        }
        catch (Exception ex)
        {
            logger.LogError(
                ex,
                "Failed syncing RevenueCat {Type} event {EventId} for user {UserId}.",
                type,
                eventId,
                userId);
        }
    }

    private static List<Guid> ResolveUserIds(RevenueCatEventDto ev)
    {
        var ids = new List<Guid>();

        if (string.Equals(ev.Type, "TRANSFER", StringComparison.OrdinalIgnoreCase))
        {
            if (ev.TransferredTo is { Count: > 0 } targets)
            {
                foreach (var raw in targets)
                {
                    if (TryParseSupabaseId(raw, out var id))
                    {
                        ids.Add(id);
                    }
                }
            }
            return ids;
        }

        if (TryParseSupabaseId(ev.AppUserId, out var primary))
        {
            ids.Add(primary);
        }

        return ids;
    }

    private static bool TryParseSupabaseId(string? raw, out Guid id)
    {
        id = Guid.Empty;
        if (string.IsNullOrWhiteSpace(raw)) return false;
        if (raw.StartsWith("$RCAnonymousID:", StringComparison.Ordinal)) return false;
        return Guid.TryParse(raw, out id);
    }
}
