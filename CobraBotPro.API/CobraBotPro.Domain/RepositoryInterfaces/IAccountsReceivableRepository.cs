using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces.Params;

namespace CobraBotPro.Domain.RepositoryInterfaces;

public interface IAccountsReceivableRepository
{
    Task<AccountsReceivable> CreateAccountsReceivableAsync(AccountsReceivable accountsReceivable);
    Task<IEnumerable<AccountsReceivable>> GetAccountsReceivableAsync(GetAccountsReceivableParams? accountsReceivableParams = null);
    Task<IEnumerable<AccountsReceivable>> GetAccountsReceivableByDebtorIdAsync(GetByDebtorIdParams getByDebtorIdParams);
    Task<AccountsReceivable?> GetAccountsReceivableByIdAsync(int id);
    void DeleteAccountsReceivable(AccountsReceivable accountsReceivable);
}