using CobraBotPro.Domain.Entities;

namespace CobraBotPro.Domain.RepositoryInterfaces;

public interface IUserRepository
{
    Task<User?> GetUserByIdAsync(long userId);
    Task CreateUserAsync(User user);
}
