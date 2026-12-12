using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using CobraBotPro.Domain.RepositoryInterfaces.Params;
using Microsoft.EntityFrameworkCore;

namespace CobraBotPro.Infrastructure.AccountsReceivableManagement;

internal class AccountsReceivableRepository(CobraBotProDbContext dbContext)
    : IAccountsReceivableRepository
{
    public async Task<AccountsReceivable> CreateAccountsReceivableAsync(AccountsReceivable accountsReceivable)
    {
        return (await dbContext.AccountsReceivables.AddAsync(accountsReceivable)).Entity;
    }

    public async Task<IEnumerable<AccountsReceivable>> GetAccountsReceivableAsync(GetAccountsReceivableParams? accountsReceivableParams = null)
    {
        IQueryable<AccountsReceivable> query = dbContext.AccountsReceivables
            .Include(ar => ar.Debtor);

        if (accountsReceivableParams != null)
        {
            query = query.Where(ar =>
                (!accountsReceivableParams.DueDate.HasValue || ar.DueDate <= accountsReceivableParams.DueDate) &&
                (!accountsReceivableParams.IsPaid.HasValue || ar.Paid == accountsReceivableParams.IsPaid));

            // Filter by debtor IDs (WHERE IN clause)
            if (accountsReceivableParams.DebtorIds != null && accountsReceivableParams.DebtorIds.Any())
            {
                query = query.Where(ar => accountsReceivableParams.DebtorIds.Contains(ar.DebtorId));
            }
        }

        return await query.ToListAsync();
    }

    public async Task<IEnumerable<AccountsReceivable>> GetAccountsReceivableByDebtorIdAsync(GetByDebtorIdParams getByDebtorIdParams)
    {
        return await dbContext.AccountsReceivables
            .Include(ar => ar.Debtor)
            .Where(ar =>
                ar.DebtorId == getByDebtorIdParams.DebtorId &&
                (!getByDebtorIdParams.DueDate.HasValue || ar.DueDate <= getByDebtorIdParams.DueDate) &&
                (!getByDebtorIdParams.IsPaid.HasValue || ar.Paid == getByDebtorIdParams.IsPaid))
            .ToListAsync();
    }

    public async Task<AccountsReceivable?> GetAccountsReceivableByIdAsync(int id)
    {
        return await dbContext.AccountsReceivables
            .Include(ar => ar.Debtor)
            .FirstOrDefaultAsync(ar => ar.Id == id);
    }

    public void DeleteAccountsReceivable(AccountsReceivable accountsReceivable)
    {
        dbContext.AccountsReceivables.Remove(accountsReceivable);
    }
}
