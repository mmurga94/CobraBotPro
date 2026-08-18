using System.Net.Http.Json;
using System.Text.Json;
using CobraBotPro.Application.Services;
using Microsoft.Extensions.Configuration;

namespace CobraBotPro.Infrastructure.GmailManagement;

internal class GoogleOAuthService(HttpClient httpClient, IConfiguration configuration) : IGoogleOAuthService
{
    private const string TokenEndpoint = "https://oauth2.googleapis.com/token";
    private const string AuthEndpoint = "https://accounts.google.com/o/oauth2/v2/auth";
    private const string GmailReadonlyScope = "https://www.googleapis.com/auth/gmail.readonly";

    private readonly string clientId = Required(configuration, "Google:ClientId");

    private readonly string clientSecret = Required(configuration, "Google:ClientSecret");

    private readonly string redirectUri = Required(configuration, "Google:RedirectUri");

    private static string Required(IConfiguration configuration, string key)
        => configuration[key] is { Length: > 0 } value && !string.IsNullOrWhiteSpace(value)
            ? value
            : throw new InvalidOperationException($"{key} no configurado");

    public string BuildConsentUrl(string state)
    {
        var query = new Dictionary<string, string>
        {
            ["client_id"] = clientId,
            ["redirect_uri"] = redirectUri,
            ["response_type"] = "code",
            ["scope"] = GmailReadonlyScope,
            // offline + consent son los que garantizan que Google devuelva refresh_token.
            ["access_type"] = "offline",
            ["prompt"] = "consent",
            ["include_granted_scopes"] = "true",
            ["state"] = state,
        };

        return $"{AuthEndpoint}?{string.Join("&", query.Select(kv => $"{Uri.EscapeDataString(kv.Key)}={Uri.EscapeDataString(kv.Value)}"))}";
    }

    public async Task<GoogleTokenResult> ExchangeCodeAsync(string code, CancellationToken cancellationToken = default)
    {
        var response = await PostTokenAsync(new Dictionary<string, string>
        {
            ["code"] = code,
            ["client_id"] = clientId,
            ["client_secret"] = clientSecret,
            ["redirect_uri"] = redirectUri,
            ["grant_type"] = "authorization_code",
        }, cancellationToken);

        var refreshToken = response.GetProperty("refresh_token").GetString()
            ?? throw new InvalidOperationException("Google no devolvió refresh_token. Revisa access_type=offline y prompt=consent.");
        var accessToken = response.GetProperty("access_token").GetString()!;

        return new GoogleTokenResult(refreshToken, accessToken);
    }

    public async Task<string> GetAccessTokenAsync(string refreshToken, CancellationToken cancellationToken = default)
    {
        var response = await PostTokenAsync(new Dictionary<string, string>
        {
            ["refresh_token"] = refreshToken,
            ["client_id"] = clientId,
            ["client_secret"] = clientSecret,
            ["grant_type"] = "refresh_token",
        }, cancellationToken);

        return response.GetProperty("access_token").GetString()!;
    }

    private async Task<JsonElement> PostTokenAsync(Dictionary<string, string> form, CancellationToken cancellationToken)
    {
        var response = await httpClient.PostAsync(TokenEndpoint, new FormUrlEncodedContent(form), cancellationToken);
        var body = await response.Content.ReadAsStringAsync(cancellationToken);

        if (!response.IsSuccessStatusCode)
        {
            // invalid_grant = el usuario revocó el acceso, o la app está en modo Testing y el
            // refresh token pasó sus 7 días de vigencia. En ambos casos hay que reconectar.
            if (body.Contains("invalid_grant", StringComparison.OrdinalIgnoreCase))
                throw new GoogleRefreshTokenRevokedException("Google rechazó el refresh token (invalid_grant).");

            throw new HttpRequestException($"Google OAuth respondió {(int)response.StatusCode}: {body}");
        }

        using var document = JsonDocument.Parse(body);
        return document.RootElement.Clone();
    }
}
