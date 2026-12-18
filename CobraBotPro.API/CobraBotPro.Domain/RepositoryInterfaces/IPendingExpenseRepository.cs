using CobraBotPro.Domain.Entities;

namespace CobraBotPro.Domain.RepositoryInterfaces;

public interface IPendingExpenseRepository
{
    Task<IEnumerable<PendingExpense>> GetPendingAsync();
    Task<PendingExpense?> GetByIdAsync(int id);
    Task<IEnumerable<string>> GetExistingExternalIdsAsync(IEnumerable<string> externalIds);
    Task<int> CountPendingAsync();
    Task CreateAsync(PendingExpense pendingExpense);

    /// <summary>De estos pendientes, los que tienen guardado su correo.</summary>
    Task<IReadOnlySet<int>> GetIdsWithEmailAsync(IEnumerable<int> pendingExpenseIds);

    Task<PendingExpenseEmail?> GetEmailAsync(int pendingExpenseId);

    /// <summary>Borra el correo de un pendiente (ya confirmado o descartado). Se aplica al guardar.</summary>
    Task RemoveEmailAsync(int pendingExpenseId);
}
