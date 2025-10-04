using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.AccountsReceivableManagement.Params;

namespace CobraBotPro.Domain.RepositoryInterfaces;

public interface IAccountsReceivableRepository
{
    Task<AccountsReceivable> CreateAccountsReceivableAsync(AccountsReceivable accountsReceivable);
    Task<IEnumerable<AccountsReceivable>> GetAccountsReceivableAsync();
    Task<IEnumerable<AccountsReceivable>> GetAccountsReceivableByDebtorIdAsync(GetByDebtorIdParams getByDebtorIdParams);
}