using System.Net;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using CobraBotPro.Infrastructure.EmailForwardingManagement;
using CobraBotPro.Infrastructure.GmailManagement;
using CobraBotPro.Infrastructure.OutlookManagement;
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
    InboundEmailWebhookService inboundEmailWebhookService,
    OutlookWebhookService outlookWebhookService,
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

    // Correo que llegó a la dirección de reenvío de un usuario (token@dominio). Lo entrega el Worker de
    // Cloudflare Email Routing: el correo crudo en el cuerpo y el destinatario del sobre en un header.
    [HttpPost("inbound-email")]
    public async Task<IActionResult> InboundEmail(CancellationToken cancellationToken)
    {
        var expectedSecret = configuration["EmailForwarding:WebhookSecret"];
        if (string.IsNullOrEmpty(expectedSecret))
        {
            logger.LogError("EmailForwarding:WebhookSecret not configured.");
            return Unauthorized(new { error = "Webhook secret not configured" });
        }

        if (!ConstantTimeEquals(Request.Headers["X-Webhook-Secret"].ToString(), expectedSecret))
        {
            logger.LogWarning("Invalid inbound email webhook secret.");
            return Unauthorized(new { error = "Invalid secret" });
        }

        var recipient = Request.Headers["X-Envelope-To"].ToString();
        if (string.IsNullOrWhiteSpace(recipient))
            return BadRequest(new { error = "Missing X-Envelope-To header" });

        // Sin try/catch, a diferencia de Pub/Sub: un error devuelve 500, el Worker contesta con un error
        // temporal y el servidor que reenvía (Gmail) reintenta la entrega más tarde.
        var result = await inboundEmailWebhookService.ProcessAsync(recipient, Request.Body, cancellationToken);

        return result == InboundEmailResult.UnknownRecipient
            ? NotFound(new { error = "Unknown recipient" })
            : Ok();
    }

    // Notificación de Microsoft Graph: llegó un correo al buzón de un usuario con Outlook conectado.
    [HttpPost("outlook")]
    public Task<IActionResult> Outlook([FromQuery] string? validationToken)
        => ReceiveOutlookAsync(validationToken, lifecycle: false);

    // Avisos de ciclo de vida de la suscripción de Graph: hay que volver a autorizarla (más o menos cada hora),
    // Graph la borró, o no pudo entregar algunas notificaciones.
    [HttpPost("outlook/lifecycle")]
    public Task<IActionResult> OutlookLifecycle([FromQuery] string? validationToken)
        => ReceiveOutlookAsync(validationToken, lifecycle: true);

    private async Task<IActionResult> ReceiveOutlookAsync(string? validationToken, bool lifecycle)
    {
        // Al crear la suscripción, Graph valida la URL: hay que devolverle el token en texto plano antes de 10 s.
        // Graph nunca manda HTML, pero se escapa igual porque cualquiera puede llamar a esta URL.
        if (validationToken is not null)
            return Content(WebUtility.HtmlEncode(validationToken), "text/plain");

        var rawBody = await ReadRequestBodyAsync(Request);

        JsonElement payload;
        try
        {
            using var document = JsonDocument.Parse(rawBody);
            payload = document.RootElement.Clone();
        }
        catch (JsonException ex)
        {
            logger.LogError(ex, "Invalid JSON payload received from Microsoft Graph.");
            return Accepted();
        }

        // Graph exige respuesta en 3 s: si tarda, retrasa y hasta descarta notificaciones. Por eso solo se
        // valida y se encola; el correo lo procesa OutlookNotificationWorker.
        outlookWebhookService.Enqueue(payload, lifecycle);
        return Accepted();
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
