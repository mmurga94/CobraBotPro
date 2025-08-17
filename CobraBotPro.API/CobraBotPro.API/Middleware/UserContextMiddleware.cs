using System.Security.Claims;

namespace CobraBotPro.API.Middleware;

public class UserContextMiddleware(RequestDelegate next)
{
    private const string UserIdContextKey = "UserId";

    public async Task InvokeAsync(HttpContext context)
    {
        if (context.User.Identity?.IsAuthenticated == true)
        {
            var userIdClaim = context.User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                           ?? context.User.FindFirst("sub")?.Value
                           ?? context.User.FindFirst("user_id")?.Value;

            if (!string.IsNullOrEmpty(userIdClaim) && Guid.TryParse(userIdClaim, out var userId))
            {
                context.Items[UserIdContextKey] = userId;
            }
        }

        await next(context);
    }
}