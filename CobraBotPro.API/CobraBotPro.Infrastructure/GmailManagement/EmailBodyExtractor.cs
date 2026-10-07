using System.Text;
using System.Text.RegularExpressions;
using Google.Apis.Gmail.v1.Data;

namespace CobraBotPro.Infrastructure.GmailManagement;

/// <summary>
/// Saca el cuerpo legible de un correo: prefiere text/plain y, si solo hay HTML, lo reduce a texto
/// plano para que las plantillas de regex puedan trabajar sobre él.
/// </summary>
internal static partial class EmailBodyExtractor
{
    /// <summary>Desde el payload MIME que devuelve la API de Gmail.</summary>
    public static string Extract(MessagePart? payload)
    {
        if (payload is null) return string.Empty;

        return Extract(FindPart(payload, "text/plain"), FindPart(payload, "text/html"));
    }

    /// <summary>Desde las partes ya decodificadas, p. ej. de un correo reenviado.</summary>
    public static string Extract(string? plain, string? html)
    {
        if (!string.IsNullOrWhiteSpace(plain)) return Normalize(plain);

        return string.IsNullOrWhiteSpace(html) ? string.Empty : Normalize(HtmlToText(html));
    }

    private static string? FindPart(MessagePart part, string mimeType)
    {
        if (string.Equals(part.MimeType, mimeType, StringComparison.OrdinalIgnoreCase)
            && part.Body?.Data is { Length: > 0 } data)
        {
            return DecodeBase64Url(data);
        }

        if (part.Parts is null) return null;

        foreach (var child in part.Parts)
        {
            var found = FindPart(child, mimeType);
            if (found is not null) return found;
        }

        return null;
    }

    private static string DecodeBase64Url(string data)
    {
        var normalized = data.Replace('-', '+').Replace('_', '/');
        normalized = normalized.PadRight(normalized.Length + (4 - normalized.Length % 4) % 4, '=');
        return Encoding.UTF8.GetString(Convert.FromBase64String(normalized));
    }

    private static string HtmlToText(string html)
    {
        var text = ScriptAndStyleRegex().Replace(html, " ");
        text = BreakRegex().Replace(text, "\n");
        text = TagRegex().Replace(text, " ");
        return System.Net.WebUtility.HtmlDecode(text);
    }

    // Se conservan los saltos de línea: los correos de banco ponen "Monto:" y el valor en
    // líneas distintas, y las plantillas se apoyan en esa estructura.
    private static string Normalize(string text)
    {
        var normalized = text.Replace('\u00a0', ' ').Replace("\r\n", "\n").Replace('\r', '\n');
        normalized = HorizontalSpaceRegex().Replace(normalized, " ");
        return BlankLinesRegex().Replace(normalized, "\n").Trim();
    }

    [GeneratedRegex(@"<(script|style)[^>]*>.*?</\1>", RegexOptions.IgnoreCase | RegexOptions.Singleline)]
    private static partial Regex ScriptAndStyleRegex();

    [GeneratedRegex(@"<br\s*/?>|</p>|</tr>|</div>", RegexOptions.IgnoreCase)]
    private static partial Regex BreakRegex();

    [GeneratedRegex(@"<[^>]+>")]
    private static partial Regex TagRegex();

    [GeneratedRegex(@"[ \t]+")]
    private static partial Regex HorizontalSpaceRegex();

    [GeneratedRegex(@"[ \t]*\n[ \t\n]*")]
    private static partial Regex BlankLinesRegex();
}
