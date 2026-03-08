using CobraBotPro.Domain.Entities;

namespace CobraBotPro.Domain.RepositoryInterfaces;

public interface IExpenseRepository
{
    Task<Expense> CreateExpenseAsync(Expense expense);
    Task<Expense?> GetExpenseByIdAsync(int expenseId);
    Task<IEnumerable<Expense>> GetExpensesByUserAsync(DateTime? startDate = null, DateTime? endDate = null);
    Task DeleteExpenseAsync(int expenseId);
}
