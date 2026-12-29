using CobraBotPro.Domain.RepositoryInterfaces;

namespace CobraBotPro.Infrastructure.UnitOfWorkManagement;

internal class UnitOfWork(CobraBotProDbContext dbContext)
    : IUnitOfWork
{
    public async Task SaveChangesAsync()
    {
        await dbContext.SaveChangesAsync();
    }

    public async Task<T> ExecuteInTransactionAsync<T>(Func<Task<T>> operation)
    {
        await using var transaction = await dbContext.Database.BeginTransactionAsync();
        var result = await operation();
        await transaction.CommitAsync();
        return result;
    }
}