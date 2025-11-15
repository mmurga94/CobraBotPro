using CobraBotPro.Application.Services;
using Microsoft.AspNetCore.Http;
using System;
using System.Threading;

namespace CobraBotPro.Infrastructure.Services;

public class CurrentUserService(IHttpContextAccessor httpContextAccessor) : ICurrentUserService
{
    private const string UserIdContextKey = "UserId";
    private static readonly AsyncLocal<Guid?> OverrideUserId = new();

    public Guid GetCurrentUserId()
    {
        var overrideUser = OverrideUserId.Value;
        if (overrideUser.HasValue && overrideUser.Value != Guid.Empty)
        {
            return overrideUser.Value;
        }

        var httpContext = httpContextAccessor.HttpContext;
        
        if (httpContext?.Items.TryGetValue(UserIdContextKey, out var userIdObj) == true && userIdObj is Guid userId)
        {
            return userId;
        }

        throw new UnauthorizedAccessException("ID de usuario no encontrado en el contexto de la solicitud. Asegúrese de que el usuario esté autenticado con un token JWT válido que contenga claims de ID de usuario.");
    }

    public IDisposable BeginUserScope(Guid userId)
    {
        var previous = OverrideUserId.Value;
        OverrideUserId.Value = userId;
        return new OverrideScope(() => OverrideUserId.Value = previous);
    }

    private sealed class OverrideScope : IDisposable
    {
        private readonly Action onDispose;
        private bool disposed;

        public OverrideScope(Action onDispose)
        {
            this.onDispose = onDispose;
        }

        public void Dispose()
        {
            if (disposed)
            {
                return;
            }

            onDispose();
            disposed = true;
        }
    }
}
