using System.Text.RegularExpressions;
using CobraBotPro.Application.Services;

namespace CobraBotPro.Application.EmailForwardingServices.Common;

/// <summary>
/// Correo con que Gmail pide confirmar que una cuenta puede reenviar a la dirección del usuario
/// ("Gmail Forwarding Confirmation" / "Confirmación de reenvío de Gmail"). No es un consumo: trae el
/// código que el usuario tiene que ingresar en Gmail y un enlace que confirma sin escribirlo.
/// </summary>
/// <param name="RequestedBy">La cuenta de Gmail que pidió reenviar.</param>
public sealed partial record GmailForwardingConfirmation(string? Code, string Url, string? RequestedBy)
{
    public static GmailForwardingConfirmation? TryParse(EmailMessage message)
    {
        // Lo manda forwarding-noreply@google.com con el enlace de verificación (".../mail/vf-..."), que
        // es lo que lo distingue en cualquier idioma.
        if (!message.From.Contains("@google.com", StringComparison.OrdinalIgnoreCase)) return null;

        var url = VerificationLinkRegex().Match(message.Body);
        if (!url.Success) return null;

        // "Confirmation code: 123456789" / "Código de confirmación: 123456789". El asunto también lo
        // trae: "(#123456789) Gmail Forwarding Confirmation - Receive Mail from ...".
        var code = CodeLineRegex().Match(message.Body) is { Success: true } line ? line.Groups["code"].Value
            : CodeRegex().Match(message.Subject) is { Success: true } inSubject ? inSubject.Value
            : null;

        // El asunto termina con la cuenta que pidió reenviar, y el cuerpo empieza con ella.
        var requestedBy = EmailRegex().Match(message.Subject) is { Success: true } inSubjectEmail ? inSubjectEmail.Value
            : EmailRegex().Match(message.Body) is { Success: true } inBody ? inBody.Value
            : null;

        return new(code, url.Value, requestedBy);
    }

    // Solo google.com o un subdominio suyo: el enlace se le muestra al usuario para que lo abra, y
    // cualquiera que conozca la dirección puede mandar un correo que parezca de Gmail.
    [GeneratedRegex(@"https://(?:[a-z0-9-]+\.)*google\.com/mail/vf-[^\s<>""']{1,900}", RegexOptions.IgnoreCase)]
    private static partial Regex VerificationLinkRegex();

    [GeneratedRegex(@":[ \t]*(?<code>\d{6,12})[ \t]*$", RegexOptions.Multiline)]
    private static partial Regex CodeLineRegex();

    [GeneratedRegex(@"(?<![\w@.])\d{6,12}(?!\d)")]
    private static partial Regex CodeRegex();

    [GeneratedRegex(@"[A-Za-z0-9._%+-]{1,64}@[A-Za-z0-9-]{1,63}(?:\.[A-Za-z0-9-]{1,63}){1,5}")]
    private static partial Regex EmailRegex();
}
