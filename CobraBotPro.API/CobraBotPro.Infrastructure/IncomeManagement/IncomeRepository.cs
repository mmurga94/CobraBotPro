using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using Microsoft.EntityFrameworkCore;

namespace CobraBotPro.Infrastructure.IncomeManagement;

internal class IncomeRepository(CobraBotProDbContext dbContext) : IIncomeRepository
{
    public async Task<Income> CreateAsync(Income income)
    {
        return (await dbContext.Incomes.AddAsync(income)).Entity;
    }

    public async Task<IEnumerable<Income>> GetByUserAsync(DateTime? startDate = null, DateTime? endDate = null)
    {
        var query = dbContext.Incomes.AsQueryable();

        if (startDate.HasValue)
            query = query.Where(i => i.Date >= DateTime.SpecifyKind(startDate.Value, DateTimeKind.Utc));

        if (endDate.HasValue)
            query = query.Where(i => i.Date <= DateTime.SpecifyKind(endDate.Value.AddDays(1).AddTicks(-1), DateTimeKind.Utc));

        return await query.OrderByDescending(i => i.Date).ToListAsync();
    }

    public async Task<Income?> GetByIdAsync(int id)
    {
        return await dbContext.Incomes.FirstOrDefaultAsync(i => i.Id == id);
    }

    public async Task DeleteAsync(int id)
    {
        await dbContext.Incomes
            .Where(i => i.Id == id)
            .ExecuteDeleteAsync();
    }
}
