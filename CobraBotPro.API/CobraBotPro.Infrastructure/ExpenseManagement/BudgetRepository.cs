using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using Microsoft.EntityFrameworkCore;

namespace CobraBotPro.Infrastructure.ExpenseManagement;

internal class BudgetRepository(CobraBotProDbContext dbContext) : IBudgetRepository
{
    public async Task<Budget> CreateAsync(Budget budget)
    {
        return (await dbContext.Budgets.AddAsync(budget)).Entity;
    }

    public async Task<IEnumerable<Budget>> GetByUserAsync()
    {
        return await dbContext.Budgets
            .Include(b => b.Category)
            .OrderBy(b => b.Category!.Name)
            .ToListAsync();
    }

    public async Task<Budget?> GetByIdAsync(int id)
    {
        return await dbContext.Budgets.FirstOrDefaultAsync(b => b.Id == id);
    }

    public async Task<bool> ExistsForCategoryAsync(int categoryId)
    {
        return await dbContext.Budgets.AnyAsync(b => b.CategoryId == categoryId);
    }

    public async Task DeleteAsync(int id)
    {
        await dbContext.Budgets
            .Where(b => b.Id == id)
            .ExecuteDeleteAsync();
    }
}
