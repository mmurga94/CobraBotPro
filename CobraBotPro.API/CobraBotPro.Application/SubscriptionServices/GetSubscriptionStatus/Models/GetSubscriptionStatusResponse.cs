using CobraBotPro.Domain.Enums;

namespace CobraBotPro.Application.SubscriptionServices.GetSubscriptionStatus.Models;

public class GetSubscriptionStatusResponse
{
    public bool IsActive { get; set; }
    public DateTime? CurrentPeriodEnd { get; set; }
    public SubscriptionStatus Status { get; set; }
}
