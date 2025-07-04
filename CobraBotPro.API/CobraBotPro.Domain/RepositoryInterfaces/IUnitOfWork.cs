namespace CobraBotPro.Domain.RepositoryInterfaces;

public interface IUnitOfWork
{
    Task SaveChangesAsync();
}
