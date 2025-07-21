using CobraBotPro.Domain.Entities;

namespace CobraBotPro.Domain.RepositoryInterfaces;

public interface IAccountsReceivableRepository
{
    Task<AccountsReceivable> CreateAccountsReceivableAsync(AccountsReceivable accountsReceivable);
    Task<IEnumerable<AccountsReceivable>> GetAccountsReceivableAsync();
    Task<IEnumerable<AccountsReceivable>> GetAccountsReceivableByDebtorIdAsync(int debtorId);
}