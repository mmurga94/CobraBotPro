using CobraBotPro.Domain.RepositoryInterfaces;

namespace CobraBotPro.Infrastructure.UnitOfWorkManagement;

internal class UnitOfWork(CobraBotProDbContext dbContext)
    : IUnitOfWork
{
    public async Task SaveChangesAsync()
    {
        await dbContext.SaveChangesAsync();
    }
}