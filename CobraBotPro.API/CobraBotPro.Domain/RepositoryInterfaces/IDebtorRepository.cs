using CobraBotPro.Domain.DebtorAggregate;

namespace CobraBotPro.Domain.RepositoryInterfaces;

public interface IDebtorRepository
{
    Task<Debtor> CreateDebtorAsync(Debtor debtor);
    Task<Debtor?> GetDebtorByIdAync(int debtorId);
    Task<IEnumerable<Debtor>> GetDebtorsAsync(DateOnly? dueDate = null);
    Task DeleteDebtor(int debtorId);
}