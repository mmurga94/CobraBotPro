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
        => await dbContext.Expenses.FindAsync(expenseId);

    public async Task<IEnumerable<Expense>> GetExpensesByUserAsync()
    {
        return await dbContext.Expenses
            .Include(e => e.Category)
            .OrderByDescending(e => e.Date)
            .ToListAsync();
    }

    public async Task DeleteExpenseAsync(int expenseId)
    {
        await dbContext.Expenses
            .Where(e => e.Id == expenseId)
            .ExecuteDeleteAsync();
    }
}
