using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;

namespace CobraBotPro.Infrastructure.UserManagement;

internal class UserRepository(CobraBotProDbContext dbContext)
    : IUserRepository
{
    public async Task CreateUserAsync(User user)
    {
        await dbContext.Users.AddAsync(user);
    }
}
