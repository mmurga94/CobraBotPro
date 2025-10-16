using CobraBotPro.Application.Services;
using CobraBotPro.Domain.RepositoryInterfaces;

namespace CobraBotPro.Infrastructure.Services;

public class SubscriptionService(ISubscriptionRepository repository) : ISubscriptionService
{
    public async Task<bool> HasActivePremiumAsync(Guid userId)
    {
        var subscription = await repository.GetByUserIdAsync(userId);
        return subscription?.IsActive() ?? false;
    }
}
