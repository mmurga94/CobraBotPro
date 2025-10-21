using CobraBotPro.Application.Services;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using Microsoft.EntityFrameworkCore;

namespace CobraBotPro.Infrastructure.UserUsageManagement;

internal class UserUsageRepository(CobraBotProDbContext context, ICurrentUserService currentUserService)
    : IUserUsageRepository
{
    public async Task<UserUsage?> GetByUserIdAsync()
    {
        return await context.UserUsages.FirstOrDefaultAsync();
    }

    public async Task<UserUsage> GetOrCreateByUserIdAsync()
    {
        var usage = await GetByUserIdAsync();

        if (usage != null)
        {
            return usage;
        }

        var newUsage = new UserUsage
        {
            UserId = currentUserService.GetCurrentUserId(),
            MonthlyVoiceMessageCount = 0,
            LastResetDate = DateTime.UtcNow,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        context.UserUsages.Add(newUsage);
        await context.SaveChangesAsync();

        return newUsage;
    }
}
