using CobraBotPro.Domain.Entities;

namespace CobraBotPro.Domain.RepositoryInterfaces;

public interface IExpenseTemplateRepository
{
    Task<ExpenseTemplate> CreateAsync(ExpenseTemplate template);
    Task<IEnumerable<ExpenseTemplate>> GetByUserAsync();
    Task DeleteAsync(int id);
}
