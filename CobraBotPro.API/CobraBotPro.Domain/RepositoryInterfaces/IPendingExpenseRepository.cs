using CobraBotPro.Domain.Entities;

namespace CobraBotPro.Domain.RepositoryInterfaces;

public interface IPendingExpenseRepository
{
    Task<IEnumerable<PendingExpense>> GetPendingAsync();
    /// <summary>
    /// Para guardarlo o descartarlo: nadie más puede tomarlo ni cambiarlo hasta que termine la transacción. Otra petición
    /// que lo pida espera, y lo recibe ya actualizado.
    /// </summary>
    Task<PendingExpense?> GetByIdForUpdateAsync(int id);
    Task<IEnumerable<string>> GetExistingExternalIdsAsync(IEnumerable<string> externalIds);
    Task<int> CountPendingAsync();
    Task CreateAsync(PendingExpense pendingExpense);

    /// <summary>De estos pendientes, los que tienen guardado su correo.</summary>
    Task<IReadOnlySet<int>> GetIdsWithEmailAsync(IEnumerable<int> pendingExpenseIds);

    Task<PendingExpenseEmail?> GetEmailAsync(int pendingExpenseId);

    /// <summary>Borra el correo de un pendiente (ya confirmado o descartado). Se aplica al guardar.</summary>
    Task RemoveEmailAsync(int pendingExpenseId);
}
