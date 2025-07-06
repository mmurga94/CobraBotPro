using CobraBotPro.Domain.Entities;

namespace CobraBotPro.Domain.RepositoryInterfaces;

public interface IDebtorRepository
{
    Task CreateDebtorAsync(Debtor debtor);
    Task<IEnumerable<Debtor>> GetDebtorsByUserIdAsync(int userId);
}