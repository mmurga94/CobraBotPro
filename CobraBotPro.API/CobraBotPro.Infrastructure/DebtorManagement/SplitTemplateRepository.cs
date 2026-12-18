using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using Microsoft.EntityFrameworkCore;

namespace CobraBotPro.Infrastructure.DebtorManagement;

internal class SplitTemplateRepository(CobraBotProDbContext dbContext) : ISplitTemplateRepository
{
    public async Task AddAsync(SplitTemplate template)
    {
        await dbContext.SplitTemplates.AddAsync(template);
    }

    public async Task<IEnumerable<SplitTemplate>> GetAllAsync()
    {
        return await dbContext.SplitTemplates
            .Include(t => t.Parts)
            .ThenInclude(p => p.Debtor)
            .OrderBy(t => t.Name)
            .AsNoTracking()
            .ToListAsync();
    }

    public async Task<SplitTemplate?> GetByIdAsync(int id)
    {
        return await dbContext.SplitTemplates
            .Include(t => t.Parts)
            .FirstOrDefaultAsync(t => t.Id == id);
    }

    public async Task DeleteAsync(int id)
    {
        // Las partes caen por cascade.
        await dbContext.SplitTemplates
            .Where(t => t.Id == id)
            .ExecuteDeleteAsync();
    }
}
