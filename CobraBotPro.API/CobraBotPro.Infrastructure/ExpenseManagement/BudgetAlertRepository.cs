using CobraBotPro.Application.Services;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.Enums;
using CobraBotPro.Domain.RepositoryInterfaces;
using Microsoft.EntityFrameworkCore;

namespace CobraBotPro.Infrastructure.ExpenseManagement;

internal class BudgetAlertRepository(CobraBotProDbContext dbContext, ICurrentUserService currentUserService) : IBudgetAlertRepository
{
    public async Task<IEnumerable<BudgetAlert>> GetForPeriodsAsync(DateOnly monthStart, DateOnly weekStart)
    {
        return await dbContext.BudgetAlerts
            .AsNoTracking()
            .Where(a => (a.Period == BudgetPeriod.Month && a.PeriodStart == monthStart) ||
                        (a.Period == BudgetPeriod.Week && a.PeriodStart == weekStart))
            .ToListAsync();
    }

    public async Task<bool> TryAddAsync(BudgetAlert alert)
    {
        // Fuera del change tracker: si chocara con otro aviso igual, no deja nada pendiente que haga fallar el
        // SaveChanges del gasto que lo disparó.
        var rows = await dbContext.Database.ExecuteSqlInterpolatedAsync($"""
            INSERT INTO "BudgetAlerts" ("UserId", "BudgetId", "Period", "PeriodStart", "Level", "SentAt")
            VALUES ({currentUserService.GetCurrentUserId()}, {alert.BudgetId}, {(int)alert.Period}, {alert.PeriodStart}, {alert.Level}, {alert.SentAt})
            ON CONFLICT ("BudgetId", "Period", "PeriodStart", "Level") DO NOTHING
            """);
        return rows == 1;
    }
}
