using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using Microsoft.EntityFrameworkCore;

namespace CobraBotPro.Infrastructure.ExpenseManagement;

internal class ExpenseTemplateRepository(CobraBotProDbContext dbContext) : IExpenseTemplateRepository
{
    public async Task<ExpenseTemplate> CreateAsync(ExpenseTemplate template)
    {
        return (await dbContext.ExpenseTemplates.AddAsync(template)).Entity;
    }

    public async Task<IEnumerable<ExpenseTemplate>> GetByUserAsync()
    {
        return await dbContext.ExpenseTemplates
            .OrderBy(t => t.Description)
            .ToListAsync();
    }

    public async Task DeleteAsync(int id)
    {
        await dbContext.ExpenseTemplates
            .Where(t => t.Id == id)
            .ExecuteDeleteAsync();
    }
}
