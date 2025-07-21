using CobraBotPro.Application.Services;
using Microsoft.AspNetCore.Http;

namespace CobraBotPro.Infrastructure.Services;

public class CurrentUserService(IHttpContextAccessor httpContextAccessor) : ICurrentUserService
{
    private const string UserIdContextKey = "UserId";

    public int GetCurrentUserId()
    {
        var httpContext = httpContextAccessor.HttpContext;
        
        if (httpContext?.Items.TryGetValue(UserIdContextKey, out var userIdObj) == true && userIdObj is int userId)
        {
            return userId;
        }

        throw new UnauthorizedAccessException("User ID not found in request context. Ensure X-User-Id header is provided.");
    }
}