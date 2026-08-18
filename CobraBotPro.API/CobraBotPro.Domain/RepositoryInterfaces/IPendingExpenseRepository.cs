using CobraBotPro.Domain.Entities;

namespace CobraBotPro.Domain.RepositoryInterfaces;

public interface IPendingExpenseRepository
{
    Task<IEnumerable<PendingExpense>> GetPendingAsync();
    Task<PendingExpense?> GetByIdAsync(int id);
    Task<IEnumerable<string>> GetExistingExternalIdsAsync(IEnumerable<string> externalIds);
    Task<int> CountPendingAsync();
    Task CreateAsync(PendingExpense pendingExpense);
}
