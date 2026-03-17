using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using Microsoft.EntityFrameworkCore;

namespace CobraBotPro.Infrastructure.ExpenseManagement;

internal class ExpenseSuperCategoryRepository(CobraBotProDbContext dbContext) : IExpenseSuperCategoryRepository
{
    public async Task<ExpenseSuperCategory> CreateAsync(ExpenseSuperCategory superCategory)
    {
        return (await dbContext.ExpenseSuperCategories.AddAsync(superCategory)).Entity;
    }

    public async Task<IEnumerable<ExpenseSuperCategory>> GetByUserAsync()
    {
        return await dbContext.ExpenseSuperCategories
            .Include(s => s.Categories)
            .OrderBy(s => s.Name)
            .ToListAsync();
    }

    public async Task<ExpenseSuperCategory?> GetByIdAsync(int id)
    {
        return await dbContext.ExpenseSuperCategories.FirstOrDefaultAsync(s => s.Id == id);
    }

    public async Task DeleteAsync(int id)
    {
        await dbContext.ExpenseSuperCategories
            .Where(s => s.Id == id)
            .ExecuteDeleteAsync();
    }
}
