using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using Microsoft.EntityFrameworkCore;

namespace CobraBotPro.Infrastructure.ExpenseManagement;

internal class ExpenseCategoryRepository(CobraBotProDbContext dbContext) : IExpenseCategoryRepository
{
    public async Task<ExpenseCategory> CreateAsync(ExpenseCategory category)
    {
        return (await dbContext.ExpenseCategories.AddAsync(category)).Entity;
    }

    public async Task<IEnumerable<ExpenseCategory>> GetByUserAsync()
    {
        return await dbContext.ExpenseCategories
            .Include(c => c.SuperCategory)
            .OrderBy(c => c.Name)
            .ToListAsync();
    }

    public async Task<ExpenseCategory?> GetByIdAsync(int id)
    {
        return await dbContext.ExpenseCategories.FirstOrDefaultAsync(c => c.Id == id);
    }

    public async Task DeleteAsync(int id)
    {
        await dbContext.ExpenseCategories
            .Where(c => c.Id == id)
            .ExecuteDeleteAsync();
    }
}
