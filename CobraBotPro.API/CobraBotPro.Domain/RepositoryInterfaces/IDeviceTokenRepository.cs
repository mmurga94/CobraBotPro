using CobraBotPro.Domain.Entities;

namespace CobraBotPro.Domain.RepositoryInterfaces;

public interface IDeviceTokenRepository
{
    Task<DeviceToken?> GetByTokenAsync(string token);
    Task<IEnumerable<DeviceToken>> GetForCurrentUserAsync();
    Task CreateAsync(DeviceToken deviceToken);
    Task DeleteAsync(string token);
}
