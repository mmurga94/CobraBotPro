namespace CobraBotPro.Infrastructure.SubscriptionManagement;

internal sealed class LemonSqueezySubscriptionEvent
{
    public required Guid UserId { get; init; }
    public required string SubscriptionId { get; init; }
    public required string EventName { get; init; }
    public required string Status { get; init; }
    public DateTimeOffset? CurrentPeriodEnd { get; init; }
}
