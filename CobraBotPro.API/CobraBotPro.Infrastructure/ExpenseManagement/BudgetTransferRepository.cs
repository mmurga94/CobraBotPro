using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using Microsoft.EntityFrameworkCore;

namespace CobraBotPro.Infrastructure.ExpenseManagement;

internal class BudgetTransferRepository(CobraBotProDbContext dbContext) : IBudgetTransferRepository
{
    public async Task<BudgetTransfer> CreateAsync(BudgetTransfer transfer)
    {
        return (await dbContext.BudgetTransfers.AddAsync(transfer)).Entity;
    }

    public async Task<IEnumerable<BudgetTransfer>> GetByMonthAsync(DateOnly month)
    {
        return await dbContext.BudgetTransfers
            .Where(t => t.Month == month)
            .OrderBy(t => t.CreatedAt)
            .ToListAsync();
    }

    public async Task<BudgetTransfer?> GetByIdAsync(int id)
    {
        return await dbContext.BudgetTransfers.FirstOrDefaultAsync(t => t.Id == id);
    }

    public async Task DeleteAsync(int id)
    {
        await dbContext.BudgetTransfers
            .Where(t => t.Id == id)
            .ExecuteDeleteAsync();
    }
}
