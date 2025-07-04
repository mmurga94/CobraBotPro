using CobraBotPro.Domain.Entities;

namespace CobraBotPro.Domain.RepositoryInterfaces;

public interface IUserRepository
{
    Task CreateUserAsync(User user);
}
