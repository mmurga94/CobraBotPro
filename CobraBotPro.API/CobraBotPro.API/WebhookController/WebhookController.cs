using System.Text;
using System.Text.Json;
using CobraBotPro.Infrastructure.SubscriptionManagement;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Logging;

namespace CobraBotPro.API.WebhookController;

[Route("api/webhooks")]
[ApiController]
[AllowAnonymous]
public class WebhookController(
    LemonSqueezyWebhookService webhookService,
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
}
