using CobraBotPro.Domain.Entities;

namespace CobraBotPro.Domain.RepositoryInterfaces;

public interface ISavingsGoalRepository
{
    Task<SavingsGoal> CreateAsync(SavingsGoal goal);
    Task<IEnumerable<SavingsGoal>> GetByUserAsync();
    Task<SavingsGoal?> GetByIdAsync(int id);
    Task DeleteAsync(int id);
}
