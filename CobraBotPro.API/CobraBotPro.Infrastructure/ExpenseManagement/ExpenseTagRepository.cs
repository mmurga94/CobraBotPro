using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using Microsoft.EntityFrameworkCore;

namespace CobraBotPro.Infrastructure.ExpenseManagement;

internal class ExpenseTagRepository(CobraBotProDbContext dbContext) : IExpenseTagRepository
{
    public async Task<ExpenseTag> CreateAsync(ExpenseTag tag)
    {
        return (await dbContext.ExpenseTags.AddAsync(tag)).Entity;
    }

    public async Task<IEnumerable<ExpenseTag>> GetByUserAsync()
    {
        return await dbContext.ExpenseTags
            .OrderBy(t => t.Name)
            .ToListAsync();
    }

    public async Task<ExpenseTag?> GetByIdAsync(int id)
    {
        return await dbContext.ExpenseTags.FirstOrDefaultAsync(t => t.Id == id);
    }

    public async Task DeleteAsync(int id)
    {
        await dbContext.ExpenseTags
            .Where(t => t.Id == id)
            .ExecuteDeleteAsync();
    }

    public async Task<IEnumerable<ExpenseTag>> GetByIdsAsync(IEnumerable<int> ids) =>
        await dbContext.ExpenseTags.Where(t => ids.Contains(t.Id)).ToListAsync();
}
