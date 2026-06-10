using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using Microsoft.EntityFrameworkCore;

namespace CobraBotPro.Infrastructure.ExperimentManagement;

// Incrementos atómicos (UPDATE ... SET col = col + 1) para evitar carreras entre requests
// concurrentes. La tabla no tiene query filter, así que estos updates no invocan a
// ICurrentUserService y funcionan para requests anónimos (onboarding pre-login).
internal class OnboardingExperimentRepository(CobraBotProDbContext context)
    : IOnboardingExperimentRepository
{
    public Task IncrementViewedAsync(string variant) =>
        context.OnboardingExperimentStats
            .Where(s => s.Variant == variant)
            .ExecuteUpdateAsync(set => set.SetProperty(s => s.Viewed, s => s.Viewed + 1));

    public Task IncrementConvertedAsync(string variant) =>
        context.OnboardingExperimentStats
            .Where(s => s.Variant == variant)
            .ExecuteUpdateAsync(set => set.SetProperty(s => s.Converted, s => s.Converted + 1));

    public async Task<IReadOnlyList<OnboardingExperimentStat>> GetAllAsync() =>
        await context.OnboardingExperimentStats.OrderBy(s => s.Variant).ToListAsync();
}
