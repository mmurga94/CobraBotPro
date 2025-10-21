using CobraBotPro.Domain.Entities;

namespace CobraBotPro.Domain.RepositoryInterfaces;

public interface IUserUsageRepository
{
    Task<UserUsage?> GetByUserIdAsync();
    Task<UserUsage> GetOrCreateByUserIdAsync();
}
