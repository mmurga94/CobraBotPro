namespace CobraBotPro.Application.Services;

public interface ISubscriptionService
{
    Task<bool> HasActivePremiumAsync(Guid userId);
}
