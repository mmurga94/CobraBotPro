using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using Microsoft.EntityFrameworkCore;

namespace CobraBotPro.Infrastructure.SubscriptionManagement;

public class RevenueCatSubscriptionRepository(CobraBotProDbContext context) : IRevenueCatSubscriptionRepository
{
    public async Task<RevenueCatSubscription?> GetByUserIdAsync(Guid userId, CancellationToken cancellationToken = default)
    {
        return await context.RevenueCatSubscriptions
            .IgnoreQueryFilters()
            .FirstOrDefaultAsync(s => s.UserId == userId, cancellationToken);
    }

    public async Task UpsertAsync(RevenueCatSubscription subscription, CancellationToken cancellationToken = default)
    {
        var existing = await GetByUserIdAsync(subscription.UserId, cancellationToken);
        var now = DateTime.UtcNow;

        if (existing == null)
        {
            subscription.CreatedAt = now;
            subscription.UpdatedAt = now;
            subscription.LastSyncedAt = now;
            context.RevenueCatSubscriptions.Add(subscription);
        }
        else
        {
            existing.RevenueCatAppUserId = subscription.RevenueCatAppUserId;
            existing.EntitlementIdentifier = subscription.EntitlementIdentifier;
            existing.ProductIdentifier = subscription.ProductIdentifier;
            existing.Store = subscription.Store;
            existing.IsActive = subscription.IsActive;
            existing.ExpiresAt = subscription.ExpiresAt;
            existing.OriginalPurchaseDate = subscription.OriginalPurchaseDate;
            existing.LastSyncedAt = now;
            existing.UpdatedAt = now;
        }

        await context.SaveChangesAsync(cancellationToken);
    }
}
