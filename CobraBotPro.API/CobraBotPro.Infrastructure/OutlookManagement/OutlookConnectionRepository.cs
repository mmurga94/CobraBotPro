using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using Microsoft.EntityFrameworkCore;

namespace CobraBotPro.Infrastructure.OutlookManagement;

internal class OutlookConnectionRepository(CobraBotProDbContext dbContext) : IOutlookConnectionRepository
{
    public async Task<OutlookConnection?> GetForCurrentUserAsync()
        => await dbContext.OutlookConnections.FirstOrDefaultAsync();

    // Sin filtro de usuario: la notificación de Graph llega sin sesión y solo trae el id de la suscripción.
    public async Task<OutlookConnection?> GetBySubscriptionIdAsync(string subscriptionId)
        => await dbContext.OutlookConnections
            .IgnoreQueryFilters()
            .FirstOrDefaultAsync(c => c.SubscriptionId == subscriptionId);

    public async Task<IEnumerable<OutlookConnection>> GetActiveAsync()
        => await dbContext.OutlookConnections
            .IgnoreQueryFilters()
            .Where(c => c.IsActive && !c.NeedsReconnect)
            .ToListAsync();

    public async Task CreateAsync(OutlookConnection connection)
        => await dbContext.OutlookConnections.AddAsync(connection);
}
