using System.Globalization;
using System.Security.Cryptography;
using System.Text;
using CobraBotPro.Application.Services;
using Microsoft.Extensions.Configuration;

namespace CobraBotPro.Infrastructure.PendingAlarmManagement;

/// <summary>
/// Firma con HMAC, con la misma clave que el state de Outlook (<c>OAuthStateService</c>). El prefijo "alarm-off"
/// separa los dos: un token no sirve como el otro. Vale solo para apagar ese día.
/// </summary>
internal class PendingAlarmTokenService(IConfiguration configuration) : IPendingAlarmTokenService
{
    private const string Purpose = "alarm-off";

    private readonly byte[] key = Encoding.UTF8.GetBytes(
        configuration["Auth:JwtSecret"] ?? throw new InvalidOperationException("Auth:JwtSecret no configurado"));

    public string Create(Guid userId, DateOnly day)
    {
        var payload = $"{userId:N}.{day:yyyyMMdd}";
        return $"{payload}.{Sign(payload)}";
    }

    public PendingAlarmToken? Validate(string token)
    {
        var parts = token.Split('.');
        if (parts.Length != 3) return null;

        var expected = Encoding.UTF8.GetBytes(Sign($"{parts[0]}.{parts[1]}"));
        var received = Encoding.UTF8.GetBytes(parts[2]);
        if (expected.Length != received.Length || !CryptographicOperations.FixedTimeEquals(expected, received))
            return null;

        if (!Guid.TryParseExact(parts[0], "N", out var userId)) return null;
        if (!DateOnly.TryParseExact(parts[1], "yyyyMMdd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var day))
            return null;

        return new PendingAlarmToken(userId, day);
    }

    private string Sign(string payload)
        => Convert.ToBase64String(HMACSHA256.HashData(key, Encoding.UTF8.GetBytes($"{Purpose}.{payload}")))
            .Replace('+', '-').Replace('/', '_').TrimEnd('=');
}
