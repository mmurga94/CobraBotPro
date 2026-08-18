using System.Security.Cryptography;
using System.Text;
using CobraBotPro.Application.Services;
using Microsoft.Extensions.Configuration;

namespace CobraBotPro.Infrastructure.GmailManagement;

internal class OAuthStateService(IConfiguration configuration) : IOAuthStateService
{
    private static readonly TimeSpan Lifetime = TimeSpan.FromMinutes(10);

    private readonly byte[] key = Encoding.UTF8.GetBytes(
        configuration["Auth:JwtSecret"] ?? throw new InvalidOperationException("Auth:JwtSecret no configurado"));

    public string Create(Guid userId)
    {
        var payload = $"{userId:N}.{DateTimeOffset.UtcNow.Add(Lifetime).ToUnixTimeSeconds()}";
        return $"{payload}.{Sign(payload)}";
    }

    public Guid? Validate(string state)
    {
        var parts = state.Split('.');
        if (parts.Length != 3) return null;

        var payload = $"{parts[0]}.{parts[1]}";

        var expected = Encoding.UTF8.GetBytes(Sign(payload));
        var received = Encoding.UTF8.GetBytes(parts[2]);
        if (expected.Length != received.Length || !CryptographicOperations.FixedTimeEquals(expected, received))
            return null;

        if (!long.TryParse(parts[1], out var expiresAt) || DateTimeOffset.UtcNow.ToUnixTimeSeconds() > expiresAt)
            return null;

        return Guid.TryParseExact(parts[0], "N", out var userId) ? userId : null;
    }

    private string Sign(string payload)
        => Convert.ToBase64String(HMACSHA256.HashData(key, Encoding.UTF8.GetBytes(payload)))
            .Replace('+', '-').Replace('/', '_').TrimEnd('=');
}
