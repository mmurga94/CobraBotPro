using CobraBotPro.Domain.Entities;

namespace CobraBotPro.Domain.RepositoryInterfaces;

public interface IBudgetTransferRepository
{
    Task<BudgetTransfer> CreateAsync(BudgetTransfer transfer);
    /// <summary>Los movimientos de un mes (<paramref name="month"/> es su primer día), del más viejo al más nuevo.</summary>
    Task<IEnumerable<BudgetTransfer>> GetByMonthAsync(DateOnly month);
    Task<BudgetTransfer?> GetByIdAsync(int id);
    Task DeleteAsync(int id);
}
