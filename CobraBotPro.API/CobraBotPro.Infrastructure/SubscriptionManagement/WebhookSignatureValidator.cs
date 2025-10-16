using System.Security.Cryptography;
using System.Text;

namespace CobraBotPro.Infrastructure.SubscriptionManagement;

public class WebhookSignatureValidator
{
    public bool ValidateSignature(string signature, string rawBody, string secret)
    {
        if (string.IsNullOrEmpty(signature) || string.IsNullOrEmpty(rawBody) || string.IsNullOrEmpty(secret))
        {
            return false;
        }

        // Generar HMAC SHA-256 hex digest del payload
        var hash = GenerateHmacSha256(rawBody, secret);

        // Comparación timing-safe para prevenir timing attacks
        var signatureBytes = Encoding.UTF8.GetBytes(signature);
        var hashBytes = Encoding.UTF8.GetBytes(hash);

        if (signatureBytes.Length != hashBytes.Length)
        {
            return false;
        }

        return CryptographicOperations.FixedTimeEquals(signatureBytes, hashBytes);
    }

    private static string GenerateHmacSha256(string data, string secret)
    {
        var keyBytes = Encoding.UTF8.GetBytes(secret);
        var dataBytes = Encoding.UTF8.GetBytes(data);

        using var hmac = new HMACSHA256(keyBytes);
        var hashBytes = hmac.ComputeHash(dataBytes);

        // Convertir a hexadecimal lowercase (formato que usa Lemon Squeezy)
        return Convert.ToHexString(hashBytes).ToLowerInvariant();
    }
}
