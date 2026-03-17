using CobraBotPro.Domain.Entities;

namespace CobraBotPro.Domain.RepositoryInterfaces;

public interface IExpenseSuperCategoryRepository
{
    Task<ExpenseSuperCategory> CreateAsync(ExpenseSuperCategory superCategory);
    Task<IEnumerable<ExpenseSuperCategory>> GetByUserAsync();
    Task<ExpenseSuperCategory?> GetByIdAsync(int id);
    Task DeleteAsync(int id);
}
