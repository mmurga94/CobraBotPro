using System.Globalization;
using System.Security.Cryptography;
using System.Text;
using CobraBotPro.Application.Services;
using Microsoft.Extensions.Configuration;

namespace CobraBotPro.Infrastructure.PendingExpenseManagement;

/// <summary>
/// Firma con HMAC, como <c>PendingAlarmTokenService</c> y con la misma clave. El prefijo "pending-expense" los separa:
/// un token no sirve como el otro. No vence por tiempo: deja de servir cuando el consumo se guarda o se descarta.
/// </summary>
internal class PendingExpenseTokenService(IConfiguration configuration) : IPendingExpenseTokenService
{
    private const string Purpose = "pending-expense";

    private readonly byte[] key = Encoding.UTF8.GetBytes(
        configuration["Auth:JwtSecret"] ?? throw new InvalidOperationException("Auth:JwtSecret no configurado"));

    public string Create(Guid userId, int pendingExpenseId)
    {
        var payload = $"{userId:N}.{pendingExpenseId}";
        return $"{payload}.{Sign(payload)}";
    }

    public PendingExpenseToken? Validate(string token)
    {
        var parts = token.Split('.');
        if (parts.Length != 3) return null;

        var expected = Encoding.UTF8.GetBytes(Sign($"{parts[0]}.{parts[1]}"));
        var received = Encoding.UTF8.GetBytes(parts[2]);
        if (!CryptographicOperations.FixedTimeEquals(expected, received)) return null;

        if (!Guid.TryParseExact(parts[0], "N", out var userId)) return null;
        if (!int.TryParse(parts[1], NumberStyles.None, CultureInfo.InvariantCulture, out var pendingExpenseId)) return null;

        return new PendingExpenseToken(userId, pendingExpenseId);
    }

    private string Sign(string payload)
        => Convert.ToBase64String(HMACSHA256.HashData(key, Encoding.UTF8.GetBytes($"{Purpose}.{payload}")))
            .Replace('+', '-').Replace('/', '_').TrimEnd('=');
}
