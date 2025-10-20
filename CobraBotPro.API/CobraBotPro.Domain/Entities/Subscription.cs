using CobraBotPro.Domain.Common;
using CobraBotPro.Domain.Enums;

namespace CobraBotPro.Domain.Entities;

public class Subscription : IHasUserId
{
    public int Id { get; set; }

    public Guid UserId { get; set; }

    public string LemonSqueezySubscriptionId { get; set; } = null!;

    public SubscriptionStatus Status { get; set; }

    public DateTime? CurrentPeriodEnd { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime UpdatedAt { get; set; }

    public bool IsActive() =>
        CurrentPeriodEnd.HasValue &&
        CurrentPeriodEnd.Value > DateTime.UtcNow &&
        (Status == SubscriptionStatus.Active ||
         Status == SubscriptionStatus.Cancelled ||
         Status == SubscriptionStatus.OnTrial);

    public bool CanPerformAction()
    {
        var lastActionTime = UpdatedAt > CreatedAt ? UpdatedAt : CreatedAt;
        var threeMinutesAgo = DateTime.UtcNow.AddMinutes(-3);
        return lastActionTime < threeMinutesAgo;
    }

    public int GetRemainingWaitSeconds()
    {
        var lastActionTime = UpdatedAt > CreatedAt ? UpdatedAt : CreatedAt;
        var canActAt = lastActionTime.AddMinutes(3);
        var remaining = canActAt - DateTime.UtcNow;
        return remaining.TotalSeconds > 0 ? (int)remaining.TotalSeconds : 0;
    }
}
