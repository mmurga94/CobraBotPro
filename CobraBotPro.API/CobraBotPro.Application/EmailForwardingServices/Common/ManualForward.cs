using System.Text.RegularExpressions;
using CobraBotPro.Application.Services;

namespace CobraBotPro.Application.EmailForwardingServices.Common;

/// <summary>
/// Un correo reenviado a mano ("Reenviar" en Gmail, Outlook o Apple Mail) llega con el usuario como
/// remitente y el correo del banco citado en el cuerpo, debajo de un bloque de encabezados ("De:",
/// "Fecha:", "Asunto:", "Para:", en español o en inglés). Las plantillas reconocen al banco por el
/// remitente, así que se rearma el correo original con lo que dice ese bloque.
/// </summary>
public static partial class ManualForward
{
    /// <summary>El correo citado, o el mismo correo si no trae un bloque de reenvío.</summary>
    public static EmailMessage Unwrap(EmailMessage message)
    {
        var lines = message.Body.Split('\n');

        for (var i = 0; i < lines.Length; i++)
        {
            var from = HeaderLineRegex().Match(lines[i]);
            if (!from.Success || !IsFrom(from) || !from.Groups["value"].Value.Contains('@')) continue;

            string? subject = null;
            var end = i + 1;
            while (end < lines.Length && HeaderLineRegex().Match(lines[end]) is { Success: true } header)
            {
                if (IsSubject(header)) subject = Value(header);
                end++;
            }

            // Todos los clientes ponen el asunto en el bloque; sin él, el "De:" es otra cosa.
            if (subject is null) continue;

            return message with
            {
                From = Value(from).Replace("*", string.Empty),
                Subject = subject,
                Body = string.Join('\n', lines[end..]).Trim(),
            };
        }

        return message;
    }

    private static bool IsFrom(Match header) => Label(header) is "from" or "de";

    private static bool IsSubject(Match header) => Label(header) is "subject" or "asunto";

    private static string Label(Match header) => header.Groups["label"].Value.ToLowerInvariant();

    private static string Value(Match header) => header.Groups["value"].Value.Trim().Trim('*').Trim();

    // Gmail en texto plano marca en negrita con asteriscos ("De: *BCP* <...>", y Outlook "*From:*").
    [GeneratedRegex(@"^\s*\**(?<label>from|de|date|fecha|sent|enviado|enviado el|subject|asunto|to|para|cc|cco|bcc|reply-to|responder a)\**\s*:\**\s*(?<value>.*)$", RegexOptions.IgnoreCase)]
    private static partial Regex HeaderLineRegex();
}
