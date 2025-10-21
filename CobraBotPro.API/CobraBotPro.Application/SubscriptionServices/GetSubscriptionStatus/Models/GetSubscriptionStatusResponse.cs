using CobraBotPro.Domain.Enums;

namespace CobraBotPro.Application.SubscriptionServices.GetSubscriptionStatus.Models;

public class GetSubscriptionStatusResponse
{
    public bool IsActive { get; set; }
    public DateTime? CurrentPeriodEnd { get; set; }
    public SubscriptionStatus Status { get; set; }
    public bool CanPerformAction { get; set; }
    public int RemainingWaitSeconds { get; set; }
    public int RemainingFreeMessages { get; set; }
}
