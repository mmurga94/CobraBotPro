using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using Microsoft.EntityFrameworkCore;

namespace CobraBotPro.Infrastructure.SavingsGoalManagement;

internal class SavingsGoalRepository(CobraBotProDbContext dbContext) : ISavingsGoalRepository
{
    public async Task<SavingsGoal> CreateAsync(SavingsGoal goal)
    {
        return (await dbContext.SavingsGoals.AddAsync(goal)).Entity;
    }

    public async Task<IEnumerable<SavingsGoal>> GetByUserAsync()
    {
        return await dbContext.SavingsGoals.OrderBy(g => g.Id).ToListAsync();
    }

    public async Task<SavingsGoal?> GetByIdAsync(int id)
    {
        return await dbContext.SavingsGoals.FirstOrDefaultAsync(g => g.Id == id);
    }

    public async Task DeleteAsync(int id)
    {
        await dbContext.SavingsGoals
            .Where(g => g.Id == id)
            .ExecuteDeleteAsync();
    }
}
