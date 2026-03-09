using CobraBotPro.Domain.Entities;

namespace CobraBotPro.Domain.RepositoryInterfaces;

public interface IUserSettingsRepository
{
    Task<UserSettings?> GetByUserIdAsync();
    Task<UserSettings> CreateAsync(UserSettings settings);
}
