using CobraBotPro.Domain.DebtorAggregate;
using CobraBotPro.Domain.RepositoryInterfaces;
using Microsoft.EntityFrameworkCore;

namespace CobraBotPro.Infrastructure.DebtorManagement;

internal class DebtorRepository(CobraBotProDbContext dbContext)
    : IDebtorRepository
{
    public async Task<Debtor> CreateDebtorAsync(Debtor debtor)
    {
        return (await dbContext.Debtors.AddAsync(debtor)).Entity;
    }

    public async Task DeleteDebtor(int debtorId)
    {
        await dbContext.Debtors
            .Where(d => d.Id == debtorId)
            .ExecuteDeleteAsync();
    }

    public async Task<Debtor?> GetDebtorByIdAync(int debtorId)
    {
        return await dbContext.Debtors
            .FirstOrDefaultAsync(d => d.Id == debtorId);
    }

    public async Task<IEnumerable<Debtor>> GetDebtorsAsync(DateOnly? dueDate = null)
    {
        IQueryable<Debtor> query = dbContext
            .Debtors
            .Include(debtor => debtor.AccountsReceivables);

        if (dueDate.HasValue)
        {
            // Only include debtors that have unpaid accounts due on or before the specified date
            query = query.Where(d => d.AccountsReceivables
                .Any(ar => ar.DueDate <= dueDate && !ar.Paid));
        }

        return await query.ToListAsync();
    }
}