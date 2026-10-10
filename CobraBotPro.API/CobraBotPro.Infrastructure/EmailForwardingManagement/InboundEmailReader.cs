using System.Security.Cryptography;
using System.Text;
using CobraBotPro.Application.Services;
using CobraBotPro.Infrastructure.GmailManagement;
using MimeKit;

namespace CobraBotPro.Infrastructure.EmailForwardingManagement;

/// <summary>
/// Convierte un correo crudo (MIME) en un <see cref="EmailMessage"/>, con el mismo criterio para el cuerpo
/// que los correos leídos de Gmail. Lo usan el Worker de Cloudflare (correos reenviados) y la conexión con
/// Outlook, que baja cada correo del banco en MIME.
/// </summary>
internal static class InboundEmailReader
{
    // Largo de la columna PendingExpense.ExternalId.
    private const int MaxIdLength = 200;

    public static EmailMessage Read(MimeMessage message)
    {
        var from = message.From.ToString();
        var subject = message.Subject ?? string.Empty;
        var body = EmailBodyExtractor.Extract(message.TextBody, message.HtmlBody);

        // La fecha del correo original: si la entrega se reintentó, la de llegada sería otra.
        var receivedAt = message.Date == DateTimeOffset.MinValue ? DateTime.UtcNow : message.Date.UtcDateTime;

        return new EmailMessage(ExternalId(message.MessageId, from, subject, body, receivedAt), from, subject, body, receivedAt);
    }

    /// <summary>
    /// El Message-ID, que el filtro de Gmail conserva: un reintento de la entrega trae el mismo. Si falta
    /// o no entra en la columna, una huella del contenido.
    /// </summary>
    private static string ExternalId(string? messageId, string from, string subject, string body, DateTime receivedAt)
    {
        if (!string.IsNullOrWhiteSpace(messageId) && messageId.Length <= MaxIdLength) return messageId;

        var fingerprint = SHA256.HashData(Encoding.UTF8.GetBytes($"{from}\n{subject}\n{receivedAt:O}\n{body}"));
        return Convert.ToHexStringLower(fingerprint);
    }
}
