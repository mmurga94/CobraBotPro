namespace CobraBotPro.Application.SubscriptionServices.SyncRevenueCatSubscription.Models;

public class SyncRevenueCatSubscriptionResponse
{
    public bool IsActive { get; set; }
    public DateTime? ExpiresAt { get; set; }
    public string? ProductIdentifier { get; set; }
    public string? Store { get; set; }
}
