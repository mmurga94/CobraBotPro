using CobraBotPro.Domain.Entities;

namespace CobraBotPro.Domain.RepositoryInterfaces;

public interface IBudgetRepository
{
    Task<Budget> CreateAsync(Budget budget);
    Task<IEnumerable<Budget>> GetByUserAsync();
    Task<Budget?> GetByIdAsync(int id);
    Task<bool> ExistsForCategoryAsync(int categoryId);
    Task<bool> ExistsForSuperCategoryAsync(int superCategoryId);
    Task DeleteAsync(int id);
}
