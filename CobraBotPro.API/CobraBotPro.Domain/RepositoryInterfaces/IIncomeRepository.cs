using CobraBotPro.Domain.Entities;

namespace CobraBotPro.Domain.RepositoryInterfaces;

public interface IIncomeRepository
{
    Task<Income> CreateAsync(Income income);
    Task<IEnumerable<Income>> GetByUserAsync(DateTime? startDate = null, DateTime? endDate = null);
    Task<Income?> GetByIdAsync(int id);
    Task DeleteAsync(int id);
}
