using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using Microsoft.EntityFrameworkCore;

namespace CobraBotPro.Infrastructure.ExpenseManagement;

internal class ExpenseRepository(CobraBotProDbContext dbContext) : IExpenseRepository
{
    public async Task<Expense> CreateExpenseAsync(Expense expense)
    {
        return (await dbContext.Expenses.AddAsync(expense)).Entity;
    }

    public async Task<Expense?> GetExpenseByIdAsync(int expenseId)
        => await dbContext.Expenses.Include(e => e.Tags).FirstOrDefaultAsync(e => e.Id == expenseId);

    public async Task<IEnumerable<Expense>> GetExpensesByUserAsync(DateTime? startDate = null, DateTime? endDate = null)
    {
        var query = dbContext.Expenses.Include(e => e.Category).Include(e => e.PaymentMethod).Include(e => e.Tags).AsQueryable();

        if (startDate.HasValue)
            query = query.Where(e => e.Date >= DateTime.SpecifyKind(startDate.Value, DateTimeKind.Utc));

        if (endDate.HasValue)
            query = query.Where(e => e.Date <= DateTime.SpecifyKind(endDate.Value.AddDays(1).AddTicks(-1), DateTimeKind.Utc));

        return await query.OrderByDescending(e => e.Date).ToListAsync();
    }

    public async Task<IEnumerable<Expense>> GetUnreconciledExpensesAsync()
        => await dbContext.Expenses
            .Where(e => e.LocalCurrencyAmount == null)
            .ToListAsync();

    public async Task DeleteExpenseAsync(int expenseId)
    {
        await dbContext.Expenses
            .Where(e => e.Id == expenseId)
            .ExecuteDeleteAsync();
    }
}
