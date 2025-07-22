using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using Microsoft.EntityFrameworkCore;

namespace CobraBotPro.Infrastructure.AccountsReceivableManagement;

internal class AccountsReceivableRepository(CobraBotProDbContext dbContext)
    : IAccountsReceivableRepository
{
    public async Task<AccountsReceivable> CreateAccountsReceivableAsync(AccountsReceivable accountsReceivable)
    {
        return (await dbContext.AccountsReceivables.AddAsync(accountsReceivable)).Entity;
    }

    public async Task<IEnumerable<AccountsReceivable>> GetAccountsReceivableAsync()
    {
        return await dbContext.AccountsReceivables.ToListAsync();
    }

    public async Task<IEnumerable<AccountsReceivable>> GetAccountsReceivableByDebtorIdAsync(int debtorId)
    {
        return await dbContext.AccountsReceivables
            .Where(ar => ar.DebtorId == debtorId)
            .Include(ar => ar.PaymentApplications)
            .ToListAsync();
    }
}