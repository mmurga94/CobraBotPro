using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using Microsoft.EntityFrameworkCore;

namespace CobraBotPro.Infrastructure.SubscriptionManagement;

public class SubscriptionRepository(CobraBotProDbContext context) : ISubscriptionRepository
{
    public async Task<Subscription?> GetByUserIdAsync()
    {
        return await context.Subscriptions
            .OrderByDescending(s => s.CreatedAt)
            .FirstOrDefaultAsync();
    }

    public async Task<Subscription?> GetByLemonSqueezyIdAsync(string lemonSqueezyId)
    {
        // Fix: Ignora query filters para permitir búsqueda desde webhooks
        return await context.Subscriptions
            .IgnoreQueryFilters()
            .FirstOrDefaultAsync(s => s.LemonSqueezySubscriptionId == lemonSqueezyId);
    }

    public async Task UpsertAsync(Subscription subscription)
    {
        var existing = await GetByLemonSqueezyIdAsync(subscription.LemonSqueezySubscriptionId);

        if (existing == null)
        {
            // Nueva subscripción - UserId ya viene asignado desde webhook
            subscription.CreatedAt = DateTime.UtcNow;
            subscription.UpdatedAt = DateTime.UtcNow;
            context.Subscriptions.Add(subscription);
        }
        else
        {
            // Actualizar existente
            existing.Status = subscription.Status;
            existing.CurrentPeriodEnd = subscription.CurrentPeriodEnd;
            existing.UpdatedAt = DateTime.UtcNow;
        }

        await context.SaveChangesAsync();
    }
}
