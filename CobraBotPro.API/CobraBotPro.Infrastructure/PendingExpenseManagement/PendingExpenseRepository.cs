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

    public async Task<PendingExpense?> GetByIdForUpdateAsync(int id)
        => await dbContext.PendingExpenses
            .FromSql($"""SELECT * FROM "PendingExpenses" WHERE "Id" = {id} FOR UPDATE""")
            .FirstOrDefaultAsync();

    public async Task<IEnumerable<string>> GetExistingExternalIdsAsync(IEnumerable<string> externalIds)
        => await dbContext.PendingExpenses
            .Where(p => externalIds.Contains(p.ExternalId))
            .Select(p => p.ExternalId)
            .ToListAsync();

    public async Task<int> CountPendingAsync()
        => await dbContext.PendingExpenses.CountAsync(p => p.Status == PendingExpenseStatus.Pending);

    public async Task CreateAsync(PendingExpense pendingExpense)
        => await dbContext.PendingExpenses.AddAsync(pendingExpense);

    public async Task<IReadOnlySet<int>> GetIdsWithEmailAsync(IEnumerable<int> pendingExpenseIds)
    {
        var ids = pendingExpenseIds.ToList();
        return (await dbContext.PendingExpenseEmails
            .Where(e => ids.Contains(e.PendingExpenseId))
            .Select(e => e.PendingExpenseId)
            .ToListAsync()).ToHashSet();
    }

    public async Task<PendingExpenseEmail?> GetEmailAsync(int pendingExpenseId)
        => await dbContext.PendingExpenseEmails.AsNoTracking().FirstOrDefaultAsync(e => e.PendingExpenseId == pendingExpenseId);

    public async Task RemoveEmailAsync(int pendingExpenseId)
    {
        var email = await dbContext.PendingExpenseEmails.FirstOrDefaultAsync(e => e.PendingExpenseId == pendingExpenseId);
        if (email is not null) dbContext.PendingExpenseEmails.Remove(email);
    }
}
