using CobraBotPro.Domain.Entities;

namespace CobraBotPro.Domain.RepositoryInterfaces;

public interface IBudgetRepository
{
    Task<Budget> CreateAsync(Budget budget);
    /// <summary>Con su categoría, super categoría y las categorías de los fondos compartidos.</summary>
    Task<IEnumerable<Budget>> GetByUserAsync();
    /// <summary>Con las categorías del fondo compartido, para poder cambiarlas.</summary>
    Task<Budget?> GetByIdAsync(int id);
    Task<bool> ExistsForCategoryAsync(int categoryId);
    Task<bool> ExistsForSuperCategoryAsync(int superCategoryId);
    Task DeleteAsync(int id);
}
