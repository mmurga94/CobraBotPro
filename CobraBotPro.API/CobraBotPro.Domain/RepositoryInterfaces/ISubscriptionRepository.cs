using CobraBotPro.Domain.Entities;

namespace CobraBotPro.Domain.RepositoryInterfaces;

public interface ISubscriptionRepository
{
    Task<Subscription?> GetByUserIdAsync();
    Task<Subscription?> GetByLemonSqueezyIdAsync(string lemonSqueezyId);
    Task UpsertAsync(Subscription subscription);
}
