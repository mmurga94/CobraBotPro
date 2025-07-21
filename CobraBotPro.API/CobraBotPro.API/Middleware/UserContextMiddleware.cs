namespace CobraBotPro.API.Middleware;

public class UserContextMiddleware(RequestDelegate next)
{
    private const string UserIdHeaderName = "X-User-Id";
    private const string UserIdContextKey = "UserId";

    public async Task InvokeAsync(HttpContext context)
    {
        if (context.Request.Headers.TryGetValue(UserIdHeaderName, out var userIdHeader))
        {
            if (int.TryParse(userIdHeader.ToString(), out var userId))
            {
                context.Items[UserIdContextKey] = userId;
            }
        }

        await next(context);
    }
}