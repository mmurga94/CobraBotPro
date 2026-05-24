using System.Net.Http.Headers;
using CobraBotPro.Application.Services;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace CobraBotPro.Infrastructure.Services;

internal class SupabaseAdminService(
    HttpClient httpClient,
    IConfiguration configuration,
    ILogger<SupabaseAdminService> logger) : ISupabaseAdminService
{
    public async Task DeleteAuthUserAsync(Guid userId, CancellationToken cancellationToken = default)
    {
        var url = configuration["Supabase:Url"]?.TrimEnd('/');
        var serviceRoleKey = configuration["Supabase:ServiceRoleKey"];

        if (string.IsNullOrWhiteSpace(url) || string.IsNullOrWhiteSpace(serviceRoleKey))
        {
            logger.LogWarning(
                "Supabase admin no configurado (Supabase:Url / Supabase:ServiceRoleKey). Se omite la eliminación del usuario de Auth {UserId}.",
                userId);
            return;
        }

        using var request = new HttpRequestMessage(HttpMethod.Delete, $"{url}/auth/v1/admin/users/{userId}");
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", serviceRoleKey);
        request.Headers.Add("apikey", serviceRoleKey);

        var response = await httpClient.SendAsync(request, cancellationToken);
        response.EnsureSuccessStatusCode();
    }
}
