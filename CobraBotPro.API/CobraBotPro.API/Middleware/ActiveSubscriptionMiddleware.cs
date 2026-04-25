using CobraBotPro.Infrastructure;
using Microsoft.EntityFrameworkCore;

namespace CobraBotPro.API.Middleware;

public class ActiveSubscriptionMiddleware(RequestDelegate next)
{
    private const string UserIdContextKey = "UserId";

    public async Task InvokeAsync(HttpContext context, CobraBotProDbContext dbContext)
    {
        var path = context.Request.Path.Value ?? string.Empty;

        if (IsAllowListed(path))
        {
            await next(context);
            return;
        }

        if (context.User.Identity?.IsAuthenticated != true)
        {
            await next(context);
            return;
        }

        if (!context.Items.TryGetValue(UserIdContextKey, out var userIdObj) || userIdObj is not Guid userId)
        {
            await next(context);
            return;
        }

        var now = DateTime.UtcNow;
        var hasActive = await dbContext.RevenueCatSubscriptions
            .IgnoreQueryFilters()
            .AsNoTracking()
            .AnyAsync(s => s.UserId == userId && s.IsActive && (s.ExpiresAt == null || s.ExpiresAt.Value.AddMinutes(10) > now));

        if (!hasActive)
        {
            context.Response.StatusCode = StatusCodes.Status402PaymentRequired;
            await context.Response.WriteAsJsonAsync(new
            {
                error = "subscription_required",
                message = "Necesitas una suscripción activa para usar la app."
            });
            return;
        }

        await next(context);
    }

    private static bool IsAllowListed(string path) =>
        path.StartsWith("/api/subscription/sync-revenuecat", StringComparison.OrdinalIgnoreCase) ||
        path.StartsWith("/api/subscription/status", StringComparison.OrdinalIgnoreCase) ||
        path.StartsWith("/api/webhooks/", StringComparison.OrdinalIgnoreCase) ||
        path.StartsWith("/health", StringComparison.OrdinalIgnoreCase) ||
        path.StartsWith("/swagger", StringComparison.OrdinalIgnoreCase) ||
        path.StartsWith("/openapi", StringComparison.OrdinalIgnoreCase);
}
