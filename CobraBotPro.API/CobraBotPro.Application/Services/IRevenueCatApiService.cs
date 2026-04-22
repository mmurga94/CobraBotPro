namespace CobraBotPro.Application.Services;

public interface IRevenueCatApiService
{
    string EntitlementIdentifier { get; }

    Task<RevenueCatSubscriberInfo?> GetSubscriberEntitlementAsync(Guid userId, CancellationToken cancellationToken = default);
}

public record RevenueCatSubscriberInfo(
    string AppUserId,
    string EntitlementIdentifier,
    bool IsActive,
    DateTime? ExpiresAt,
    DateTime? OriginalPurchaseDate,
    string? ProductIdentifier,
    string? Store
);
