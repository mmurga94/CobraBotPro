using CobraBotPro.Domain.Entities;

namespace CobraBotPro.Domain.RepositoryInterfaces;

public interface IExpenseTagRepository
{
    Task<ExpenseTag> CreateAsync(ExpenseTag tag);
    Task<IEnumerable<ExpenseTag>> GetByUserAsync();
    Task<ExpenseTag?> GetByIdAsync(int id);
    Task DeleteAsync(int id);
    Task<IEnumerable<ExpenseTag>> GetByIdsAsync(IEnumerable<int> ids);
}
