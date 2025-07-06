using CobraBotPro.Domain.Entities;

namespace CobraBotPro.Domain.RepositoryInterfaces;

public interface IAccountsReceivableRepository
{
    Task CreateAccountsReceivableAsync(AccountsReceivable accountsReceivable);
    Task<IEnumerable<AccountsReceivable>> GetAccountsReceivableByUserIdAsync(int userId);
    Task<IEnumerable<AccountsReceivable>> GetAccountsReceivableByDebtorIdAsync(int debtorId);
}