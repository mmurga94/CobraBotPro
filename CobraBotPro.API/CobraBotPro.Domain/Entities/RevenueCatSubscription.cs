using CobraBotPro.Domain.Common;

namespace CobraBotPro.Domain.Entities;

public class RevenueCatSubscription : IHasUserId
{
    public int Id { get; set; }

    public Guid UserId { get; set; }

    public string RevenueCatAppUserId { get; set; } = null!;

    public string EntitlementIdentifier { get; set; } = null!;

    public string? ProductIdentifier { get; set; }

    public string? Store { get; set; }

    public bool IsActive { get; set; }

    public DateTime? ExpiresAt { get; set; }

    public DateTime? OriginalPurchaseDate { get; set; }

    public DateTime LastSyncedAt { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime UpdatedAt { get; set; }

    public bool IsPremiumNow() =>
        IsActive && (ExpiresAt == null || ExpiresAt > DateTime.UtcNow);
}
