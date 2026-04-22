using CobraBotPro.Domain.Entities;

namespace CobraBotPro.Domain.RepositoryInterfaces;

public interface IRevenueCatSubscriptionRepository
{
    Task<RevenueCatSubscription?> GetByUserIdAsync(Guid userId, CancellationToken cancellationToken = default);
    Task UpsertAsync(RevenueCatSubscription subscription, CancellationToken cancellationToken = default);
}
