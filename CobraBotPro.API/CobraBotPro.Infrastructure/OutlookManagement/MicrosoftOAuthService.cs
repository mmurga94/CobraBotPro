using System.Text.Json;
using CobraBotPro.Application.Services;
using Microsoft.Extensions.Configuration;

namespace CobraBotPro.Infrastructure.OutlookManagement;

internal class MicrosoftOAuthService(HttpClient httpClient, IConfiguration configuration) : IMicrosoftOAuthService
{
    // "common" acepta cuentas personales (Hotmail, Outlook.com, Live) y de trabajo o estudio.
    private const string AuthorityUrl = "https://login.microsoftonline.com/common/oauth2/v2.0";

    // offline_access es el que hace que Microsoft devuelva refresh_token; User.Read, para leer la dirección
    // del buzón. Ninguno pide aprobación de un administrador.
    private const string Scopes = "offline_access Mail.Read User.Read";

    private readonly string clientId = Required(configuration, "Microsoft:ClientId");

    private readonly string clientSecret = Required(configuration, "Microsoft:ClientSecret");

    private readonly string redirectUri = Required(configuration, "Microsoft:RedirectUri");

    private static string Required(IConfiguration configuration, string key)
        => configuration[key] is { } value && !string.IsNullOrWhiteSpace(value)
            ? value
            : throw new InvalidOperationException($"{key} no configurado");

    public string BuildConsentUrl(string state)
    {
        var query = new Dictionary<string, string>
        {
            ["client_id"] = clientId,
            ["redirect_uri"] = redirectUri,
            ["response_type"] = "code",
            ["response_mode"] = "query",
            ["scope"] = Scopes,
            // El navegador puede tener abierta otra cuenta de Microsoft (p. ej. la del trabajo): que elija.
            ["prompt"] = "select_account",
            ["state"] = state,
        };

        return $"{AuthorityUrl}/authorize?{string.Join("&", query.Select(kv => $"{Uri.EscapeDataString(kv.Key)}={Uri.EscapeDataString(kv.Value)}"))}";
    }

    public Task<MicrosoftTokenResult> ExchangeCodeAsync(string code, CancellationToken cancellationToken = default)
        => PostTokenAsync(new Dictionary<string, string>
        {
            ["client_id"] = clientId,
            ["client_secret"] = clientSecret,
            ["code"] = code,
            ["redirect_uri"] = redirectUri,
            ["grant_type"] = "authorization_code",
            ["scope"] = Scopes,
        }, cancellationToken);

    public Task<MicrosoftTokenResult> RefreshAsync(string refreshToken, CancellationToken cancellationToken = default)
        => PostTokenAsync(new Dictionary<string, string>
        {
            ["client_id"] = clientId,
            ["client_secret"] = clientSecret,
            ["refresh_token"] = refreshToken,
            ["grant_type"] = "refresh_token",
            ["scope"] = Scopes,
        }, cancellationToken);

    private async Task<MicrosoftTokenResult> PostTokenAsync(Dictionary<string, string> form, CancellationToken cancellationToken)
    {
        using var response = await httpClient.PostAsync($"{AuthorityUrl}/token", new FormUrlEncodedContent(form), cancellationToken);
        var body = await response.Content.ReadAsStringAsync(cancellationToken);

        if (!response.IsSuccessStatusCode)
        {
            // invalid_grant: el usuario quitó el permiso o el token venció. interaction_required: Microsoft
            // quiere que vuelva a iniciar sesión (p. ej. le pide verificar su identidad). Solo lo arregla
            // volver a conectar. Otros errores (invalid_client: venció nuestro client secret) son nuestros.
            if (ErrorCode(body) is "invalid_grant" or "interaction_required")
                throw new MicrosoftRefreshTokenRevokedException($"Microsoft rechazó el token: {body}");

            throw new HttpRequestException($"Microsoft OAuth respondió {(int)response.StatusCode}: {body}");
        }

        using var document = JsonDocument.Parse(body);
        var root = document.RootElement;

        var refreshToken = root.TryGetProperty("refresh_token", out var refresh) ? refresh.GetString() : null;

        return new MicrosoftTokenResult(
            root.GetProperty("access_token").GetString()!,
            refreshToken ?? throw new InvalidOperationException("Microsoft no devolvió refresh_token. Revisa el scope offline_access."));
    }

    private static string? ErrorCode(string body)
    {
        try
        {
            using var document = JsonDocument.Parse(body);
            return document.RootElement.TryGetProperty("error", out var error) ? error.GetString() : null;
        }
        catch (JsonException)
        {
            return null;
        }
    }
}
