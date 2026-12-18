using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using Microsoft.EntityFrameworkCore;

namespace CobraBotPro.Infrastructure.UserSettingsManagement;

internal class UserSettingsRepository(CobraBotProDbContext context)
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

    public async Task<IReadOnlyList<Guid>> GetUserIdsWithPendingAlarmAsync()
    {
        // Igual que ActiveSubscriptionMiddleware: a quien no tiene la suscripción al día la app no lo deja entrar a
        // revisar ni a apagarla.
        var now = DateTime.UtcNow;
        return await context.UserSettings
            .IgnoreQueryFilters()
            .Where(s => s.PendingAlarmEnabled)
            .Where(s => context.RevenueCatSubscriptions.IgnoreQueryFilters()
                .Any(r => r.UserId == s.UserId && r.IsActive && (r.ExpiresAt == null || r.ExpiresAt.Value.AddMinutes(10) > now)))
            .Select(s => s.UserId)
            .ToListAsync();
    }
}
