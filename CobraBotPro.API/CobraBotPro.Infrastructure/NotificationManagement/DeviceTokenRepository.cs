using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using Microsoft.EntityFrameworkCore;

namespace CobraBotPro.Infrastructure.NotificationManagement;

internal class DeviceTokenRepository(CobraBotProDbContext dbContext) : IDeviceTokenRepository
{
    // Sin filtro de usuario: un mismo dispositivo puede haber quedado registrado con otra cuenta.
    public async Task<DeviceToken?> GetByTokenAsync(string token)
        => await dbContext.DeviceTokens.IgnoreQueryFilters().FirstOrDefaultAsync(d => d.Token == token);

    public async Task<IEnumerable<DeviceToken>> GetForCurrentUserAsync()
        => await dbContext.DeviceTokens.ToListAsync();

    public async Task CreateAsync(DeviceToken deviceToken)
        => await dbContext.DeviceTokens.AddAsync(deviceToken);

    public async Task DeleteAsync(string token)
        => await dbContext.DeviceTokens.IgnoreQueryFilters().Where(d => d.Token == token).ExecuteDeleteAsync();
}
