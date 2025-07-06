using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using Microsoft.EntityFrameworkCore;

namespace CobraBotPro.Infrastructure.DebtorManagement;

internal class DebtorRepository(CobraBotProDbContext dbContext)
    : IDebtorRepository
{
    public async Task CreateDebtorAsync(Debtor debtor)
    {
        await dbContext.Debtors.AddAsync(debtor);
    }

    public async Task<IEnumerable<Debtor>> GetDebtorsByUserIdAsync(int userId)
    {
        return await dbContext.Debtors
            .Where(d => d.UserId == userId)
            .ToListAsync();
    }
}