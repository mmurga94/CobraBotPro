using CobraBotPro.Domain.Entities;

namespace CobraBotPro.Domain.RepositoryInterfaces;

public interface IExpenseCategoryRepository
{
    Task<ExpenseCategory> CreateAsync(ExpenseCategory category);
    Task<IEnumerable<ExpenseCategory>> GetByUserAsync();
    Task<ExpenseCategory?> GetByIdAsync(int id);
    Task DeleteAsync(int id);
}
