using CobraBotPro.Application.Services;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using Microsoft.EntityFrameworkCore;

namespace CobraBotPro.Infrastructure.UserSettingsManagement;

internal class UserSettingsRepository(CobraBotProDbContext context, ICurrentUserService currentUserService)
    : IUserSettingsRepository
{
    public async Task<UserSettings?> GetByUserIdAsync()
    {
        return await context.UserSettings.FirstOrDefaultAsync();
    }

    public async Task<UserSettings> CreateAsync(UserSettings settings)
    {
        context.UserSettings.Add(settings);
        await context.SaveChangesAsync();
        return settings;
    }
}
