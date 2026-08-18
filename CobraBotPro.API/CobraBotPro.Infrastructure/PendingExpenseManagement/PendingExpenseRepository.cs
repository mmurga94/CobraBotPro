using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.Enums;
using CobraBotPro.Domain.RepositoryInterfaces;
using Microsoft.EntityFrameworkCore;

namespace CobraBotPro.Infrastructure.PendingExpenseManagement;

internal class PendingExpenseRepository(CobraBotProDbContext dbContext) : IPendingExpenseRepository
{
    public async Task<IEnumerable<PendingExpense>> GetPendingAsync()
        => await dbContext.PendingExpenses
            .Include(p => p.SuggestedCategory)
            .Where(p => p.Status == PendingExpenseStatus.Pending)
            .OrderByDescending(p => p.Date)
            .ToListAsync();

    public async Task<PendingExpense?> GetByIdAsync(int id)
        => await dbContext.PendingExpenses.FirstOrDefaultAsync(p => p.Id == id);

    public async Task<IEnumerable<string>> GetExistingExternalIdsAsync(IEnumerable<string> externalIds)
        => await dbContext.PendingExpenses
            .Where(p => externalIds.Contains(p.ExternalId))
            .Select(p => p.ExternalId)
            .ToListAsync();

    public async Task<int> CountPendingAsync()
        => await dbContext.PendingExpenses.CountAsync(p => p.Status == PendingExpenseStatus.Pending);

    public async Task CreateAsync(PendingExpense pendingExpense)
        => await dbContext.PendingExpenses.AddAsync(pendingExpense);
}
