using CobraBotPro.Application.Services;
using Microsoft.AspNetCore.Http;

namespace CobraBotPro.Infrastructure.Services;

public class CurrentUserService(IHttpContextAccessor httpContextAccessor) : ICurrentUserService
{
    private const string UserIdContextKey = "UserId";

    public Guid GetCurrentUserId()
    {
        var httpContext = httpContextAccessor.HttpContext;
        
        if (httpContext?.Items.TryGetValue(UserIdContextKey, out var userIdObj) == true && userIdObj is Guid userId)
        {
            return userId;
        }

        throw new UnauthorizedAccessException("User ID not found in request context. Ensure user is authenticated with a valid JWT token containing user ID claims.");
    }
}