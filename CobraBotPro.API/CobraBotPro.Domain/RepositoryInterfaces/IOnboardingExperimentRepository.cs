using CobraBotPro.Domain.Entities;

namespace CobraBotPro.Domain.RepositoryInterfaces;

public interface IOnboardingExperimentRepository
{
    Task IncrementViewedAsync(string variant);
    Task IncrementConvertedAsync(string variant);
    Task<IReadOnlyList<OnboardingExperimentStat>> GetAllAsync();
}
