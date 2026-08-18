using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using Microsoft.EntityFrameworkCore;

namespace CobraBotPro.Infrastructure.GmailManagement;

internal class GmailConnectionRepository(CobraBotProDbContext dbContext) : IGmailConnectionRepository
{
    public async Task<GmailConnection?> GetForCurrentUserAsync()
        => await dbContext.GmailConnections.FirstOrDefaultAsync();

    // Sin filtro de usuario: el webhook llega sin sesión y solo trae el emailAddress.
    public async Task<GmailConnection?> GetByEmailAddressAsync(string emailAddress)
        => await dbContext.GmailConnections
            .IgnoreQueryFilters()
            .FirstOrDefaultAsync(c => c.EmailAddress == emailAddress);

    public async Task<IEnumerable<GmailConnection>> GetExpiringWatchesAsync(DateTime before)
        => await dbContext.GmailConnections
            .IgnoreQueryFilters()
            .Where(c => c.IsActive && !c.NeedsReconnect)
            .Where(c => c.WatchExpiration == null || c.WatchExpiration < before)
            .ToListAsync();

    public async Task CreateAsync(GmailConnection connection)
        => await dbContext.GmailConnections.AddAsync(connection);
}
