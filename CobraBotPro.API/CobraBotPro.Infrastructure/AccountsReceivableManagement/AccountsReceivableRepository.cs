using CobraBotPro.Domain.AccountsReceivableManagement.Params;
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

    public async Task<IEnumerable<AccountsReceivable>> GetAccountsReceivableByDebtorIdAsync(GetByDebtorIdParams getByDebtorIdParams)
    {
        return await dbContext.AccountsReceivables
            .Where(ar => 
                ar.DebtorId == getByDebtorIdParams.DebtorId &&
                (!getByDebtorIdParams.DueDate.HasValue || ar.DueDate <= getByDebtorIdParams.DueDate) &&
                (!getByDebtorIdParams.IsPaid.HasValue || ar.Paid == getByDebtorIdParams.IsPaid))
            .ToListAsync();
    }
}