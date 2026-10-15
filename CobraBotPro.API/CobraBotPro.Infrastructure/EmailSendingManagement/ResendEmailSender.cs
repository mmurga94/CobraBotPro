using System.Net.Http.Headers;
using System.Net.Http.Json;
using CobraBotPro.Application.Services;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace CobraBotPro.Infrastructure.EmailSendingManagement;

/// <summary>
/// Manda los correos con Resend (https://resend.com/docs/api-reference/emails/send-email). <c>Resend:From</c> tiene
/// que ser de un dominio verificado en Resend, p. ej. <c>Cerdito &lt;pasos@cerdito.app&gt;</c>.
/// </summary>
internal class ResendEmailSender(
    HttpClient httpClient,
    IConfiguration configuration,
    ILogger<ResendEmailSender> logger) : IEmailSender
{
    private const string Endpoint = "https://api.resend.com/emails";

    public async Task SendAsync(OutgoingEmail email, CancellationToken cancellationToken = default)
    {
        var apiKey = configuration["Resend:ApiKey"];
        var from = configuration["Resend:From"];
        if (string.IsNullOrWhiteSpace(apiKey) || string.IsNullOrWhiteSpace(from))
            throw new InvalidOperationException("Resend no configurado (Resend:ApiKey / Resend:From)");

        using var request = new HttpRequestMessage(HttpMethod.Post, Endpoint)
        {
            Content = JsonContent.Create(new
            {
                from,
                to = new[] { email.To },
                subject = email.Subject,
                html = email.Html,
                text = email.Text,
            }),
        };
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", apiKey);

        using var response = await httpClient.SendAsync(request, cancellationToken);
        if (!response.IsSuccessStatusCode)
        {
            // Resend explica en el cuerpo qué falló (dominio sin verificar, key inválida, límite).
            logger.LogError("Resend respondió {StatusCode} al mandar «{Subject}»: {Body}",
                (int)response.StatusCode, email.Subject, await response.Content.ReadAsStringAsync(cancellationToken));
            response.EnsureSuccessStatusCode();
        }
    }
}
