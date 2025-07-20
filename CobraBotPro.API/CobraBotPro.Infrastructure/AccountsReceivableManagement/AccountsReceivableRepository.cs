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

    public async Task<IEnumerable<AccountsReceivable>> GetAccountsReceivableByUserIdAsync(int userId)
    {
        return await dbContext.AccountsReceivables
            .Where(ar => ar.UserId == userId)
            .ToListAsync();
    }

    public async Task<IEnumerable<AccountsReceivable>> GetAccountsReceivableByDebtorIdAsync(int debtorId)
    {
        return await dbContext.AccountsReceivables
            .Where(ar => ar.DebtorId == debtorId)
            .ToListAsync();
    }
}