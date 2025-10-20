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
}
