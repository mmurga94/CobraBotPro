namespace CobraBotPro.Domain.RepositoryInterfaces;

public interface IUnitOfWork
{
    Task SaveChangesAsync();

    /// <summary>Todo lo que guarde <paramref name="operation"/> queda junto; si lanza, no queda nada.</summary>
    Task<T> ExecuteInTransactionAsync<T>(Func<Task<T>> operation);
}
