using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using CobraBotPro.Infrastructure.GmailManagement;
using CobraBotPro.Infrastructure.SubscriptionManagement;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CobraBotPro.API.WebhookController;

[Route("api/webhooks")]
[ApiController]
[AllowAnonymous]
public class WebhookController(
    LemonSqueezyWebhookService webhookService,
    RevenueCatWebhookService revenueCatWebhookService,
    GmailWebhookService gmailWebhookService,
    WebhookSignatureValidator signatureValidator,
    IConfiguration configuration,
    ILogger<WebhookController> logger) : ControllerBase
{
    [HttpPost("lemonsqueezy")]
    public async Task<IActionResult> LemonSqueezy()
    {
        var rawBody = await ReadRequestBodyAsync();
        if (string.IsNullOrWhiteSpace(rawBody))
        {
            logger.LogWarning("Received Lemon Squeezy webhook with empty body.");
            return BadRequest(new { error = "Empty request body" });
        }

        if (!TryValidateSignature(rawBody, out var unauthorizedResult))
        {
            return unauthorizedResult;
        }

        if (!TryParsePayload(rawBody, out var payload))
        {
            return Ok(); // Avoid retries on malformed payloads
        }

        try
        {
            await webhookService.ProcessWebhookAsync(payload);
            logger.LogInformation("Lemon Squeezy webhook processed successfully.");
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Unhandled error while processing Lemon Squeezy webhook.");
        }

        return Ok();

        async Task<string> ReadRequestBodyAsync()
        {
            Request.EnableBuffering();

            using var reader = new StreamReader(
                Request.Body,
                encoding: Encoding.UTF8,
                detectEncodingFromByteOrderMarks: false,
                bufferSize: 1024,
                leaveOpen: true);

            var body = await reader.ReadToEndAsync();
            Request.Body.Position = 0;
            return body;
        }

        bool TryValidateSignature(string body, out IActionResult result)
        {
            var signature = Request.Headers["X-Signature"].ToString();
            var secret = configuration["LemonSqueezy:WebhookSecret"];

            if (string.IsNullOrEmpty(secret))
            {
                logger.LogError("LemonSqueezy:WebhookSecret not configured.");
                result = Unauthorized(new { error = "Webhook secret not configured" });
                return false;
            }

            if (!signatureValidator.ValidateSignature(signature, body, secret))
            {
                logger.LogWarning("Invalid Lemon Squeezy webhook signature.");
                result = Unauthorized(new { error = "Invalid signature" });
                return false;
            }

            result = default!;
            return true;
        }

        bool TryParsePayload(string body, out JsonElement payload)
        {
            try
            {
                using var document = JsonDocument.Parse(body);
                payload = document.RootElement.Clone();
                return true;
            }
            catch (JsonException ex)
            {
                logger.LogError(ex, "Invalid JSON payload received from Lemon Squeezy.");
                payload = default;
                return false;
            }
        }
    }

    [HttpPost("revenuecat")]
    public async Task<IActionResult> RevenueCat(CancellationToken cancellationToken)
    {
        var rawBody = await ReadRequestBodyAsync(Request);
        if (string.IsNullOrWhiteSpace(rawBody))
        {
            logger.LogWarning("Received RevenueCat webhook with empty body.");
            return BadRequest(new { error = "Empty request body" });
        }

        var expectedHeader = configuration["RevenueCat:WebhookAuthorizationHeader"];
        if (string.IsNullOrEmpty(expectedHeader))
        {
            logger.LogError("RevenueCat:WebhookAuthorizationHeader not configured.");
            return Unauthorized(new { error = "Webhook secret not configured" });
        }

        var receivedHeader = Request.Headers.Authorization.ToString();
        if (!ConstantTimeEquals(receivedHeader, expectedHeader))
        {
            logger.LogWarning("Invalid RevenueCat webhook Authorization header.");
            return Unauthorized(new { error = "Invalid signature" });
        }

        JsonElement payload;
        try
        {
            using var document = JsonDocument.Parse(rawBody);
            payload = document.RootElement.Clone();
        }
        catch (JsonException ex)
        {
            logger.LogError(ex, "Invalid JSON payload received from RevenueCat.");
            return Ok();
        }

        try
        {
            await revenueCatWebhookService.ProcessWebhookAsync(payload, cancellationToken);
            logger.LogInformation("RevenueCat webhook processed successfully.");
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Unhandled error while processing RevenueCat webhook.");
        }

        return Ok();
    }

    // Notificación push de Google Pub/Sub. Pub/Sub no permite headers personalizados, así que el
    // secreto compartido viaja en la query string de la URL de la suscripción.
    [HttpPost("gmail")]
    public async Task<IActionResult> Gmail([FromQuery] string? token, CancellationToken cancellationToken)
    {
        var expectedToken = configuration["Google:WebhookSecret"];
        if (string.IsNullOrEmpty(expectedToken))
        {
            logger.LogError("Google:WebhookSecret not configured.");
            return Unauthorized(new { error = "Webhook secret not configured" });
        }

        if (!ConstantTimeEquals(token ?? string.Empty, expectedToken))
        {
            logger.LogWarning("Invalid Gmail webhook token.");
            return Unauthorized(new { error = "Invalid token" });
        }

        var rawBody = await ReadRequestBodyAsync(Request);
        if (string.IsNullOrWhiteSpace(rawBody))
        {
            logger.LogWarning("Received Gmail webhook with empty body.");
            return Ok();
        }

        JsonElement payload;
        try
        {
            using var document = JsonDocument.Parse(rawBody);
            payload = document.RootElement.Clone();
        }
        catch (JsonException ex)
        {
            logger.LogError(ex, "Invalid JSON payload received from Pub/Sub.");
            return Ok();
        }

        // Siempre 200: un error aquí solo haría que Pub/Sub reintente en bucle.
        try
        {
            await gmailWebhookService.ProcessWebhookAsync(payload, cancellationToken);
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Unhandled error while processing Gmail webhook.");
        }

        return Ok();
    }

    private static async Task<string> ReadRequestBodyAsync(HttpRequest request)
    {
        request.EnableBuffering();
        using var reader = new StreamReader(
            request.Body,
            encoding: Encoding.UTF8,
            detectEncodingFromByteOrderMarks: false,
            bufferSize: 1024,
            leaveOpen: true);

        var body = await reader.ReadToEndAsync();
        request.Body.Position = 0;
        return body;
    }

    private static bool ConstantTimeEquals(string a, string b)
    {
        if (string.IsNullOrEmpty(a) || string.IsNullOrEmpty(b)) return false;
        var aBytes = Encoding.UTF8.GetBytes(a);
        var bBytes = Encoding.UTF8.GetBytes(b);
        if (aBytes.Length != bBytes.Length) return false;
        return CryptographicOperations.FixedTimeEquals(aBytes, bBytes);
    }
}
