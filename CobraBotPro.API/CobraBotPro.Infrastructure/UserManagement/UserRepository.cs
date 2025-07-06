using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using Microsoft.EntityFrameworkCore;

namespace CobraBotPro.Infrastructure.UserManagement;

internal class UserRepository(CobraBotProDbContext dbContext)
    : IUserRepository
{
    public async Task CreateUserAsync(User user)
    {
        await dbContext.Users.AddAsync(user);
    }

    public async Task<User?> GetUserByIdAsync(long userId)
    {
        return await dbContext.Users
            .FirstOrDefaultAsync(u => u.Id == userId);
    }
}
