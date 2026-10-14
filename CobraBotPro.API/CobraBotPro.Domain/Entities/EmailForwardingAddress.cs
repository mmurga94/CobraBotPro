using System.Security.Cryptography;
using CobraBotPro.Domain.Common;

namespace CobraBotPro.Domain.Entities;

/// <summary>
/// Dirección propia del usuario (<c>token@dominio</c>) a la que reenvía los correos de su banco, p. ej.
/// con un filtro de Gmail. Cuando llega un correo, el token es lo único que dice de quién es: no se tiene que
/// poder adivinar, porque quien lo conozca puede meter consumos en su cola de revisión.
/// </summary>
public class EmailForwardingAddress : IHasUserId
{
    // Letra y número, letra y número, guion, letra y número, letra y número (p. ej. k7m2-x9p4): el usuario la lee
    // en la app o en el correo y la escribe en Gmail. Sin l, o, 0 ni 1, que se confunden. Son unos 1.360 millones
    // (24 × 8 por par): no se adivina, y un error al escribirla casi nunca cae en la de otro usuario. Si justo sale
    // una que ya existe, el índice único lo rechaza y el usuario lo vuelve a intentar.
    private const string TokenLetters = "abcdefghijkmnpqrstuvwxyz";
    private const string TokenDigits = "23456789";

    private EmailForwardingAddress() { }

    public int Id { get; private set; }

    public Guid UserId { get; set; }

    /// <summary>Parte local de la dirección, en minúsculas.</summary>
    public string Token { get; private set; } = string.Empty;

    public DateTime CreatedAt { get; private set; }

    /// <summary>
    /// Último correo que llegó a la dirección, sin contar la confirmación de Gmail. Dice si el reenvío
    /// ya funciona, aunque el correo no haya sido un consumo.
    /// </summary>
    public DateTime? LastEmailReceivedAt { get; private set; }

    /// <summary>
    /// Código con que Gmail pide confirmar que la cuenta que lo solicitó puede reenviar a esta dirección.
    /// Se le muestra al usuario para que lo ingrese en Gmail.
    /// </summary>
    public string? ConfirmationCode { get; private set; }

    /// <summary>Enlace del mismo correo de Gmail que confirma el reenvío sin escribir el código.</summary>
    public string? ConfirmationUrl { get; private set; }

    /// <summary>La cuenta de Gmail que pidió reenviar, para que el usuario reconozca que fue él.</summary>
    public string? ConfirmationRequestedBy { get; private set; }

    public DateTime? ConfirmationReceivedAt { get; private set; }

    /// <summary>Cuándo el usuario abrió desde la app el enlace de confirmación.</summary>
    public DateTime? ConfirmationOpenedAt { get; private set; }

    public static EmailForwardingAddress Create()
        => new() { Token = NewToken(), CreatedAt = DateTime.UtcNow };

    /// <summary>La dirección anterior deja de funcionar en el acto.</summary>
    public void Regenerate()
    {
        Token = NewToken();
        CreatedAt = DateTime.UtcNow;
        LastEmailReceivedAt = null;
        ConfirmationCode = null;
        ConfirmationUrl = null;
        ConfirmationRequestedBy = null;
        ConfirmationReceivedAt = null;
        ConfirmationOpenedAt = null;
    }

    public void RecordConfirmation(string? code, string? url, string? requestedBy)
    {
        ConfirmationCode = code;
        ConfirmationUrl = url;
        ConfirmationRequestedBy = requestedBy;
        ConfirmationReceivedAt = DateTime.UtcNow;
    }

    public void RecordConfirmationOpened() => ConfirmationOpenedAt = DateTime.UtcNow;

    public void RecordEmailReceived() => LastEmailReceivedAt = DateTime.UtcNow;

    /// <summary>
    /// La confirmación sigue haciendo falta mientras no haya llegado ningún correo después de ella: el
    /// primero que llega por el filtro prueba que el reenvío ya quedó confirmado.
    /// </summary>
    public bool AwaitsConfirmation
        => ConfirmationReceivedAt is { } requestedAt && (LastEmailReceivedAt is null || LastEmailReceivedAt < requestedAt);

    /// <summary>
    /// El usuario abrió el enlace del último pedido de Gmail. Gmail no avisa si después confirmó: la app lo
    /// da por hecho y pliega el aviso, con la opción de volver a abrirlo si no llegó a confirmar. Un pedido
    /// nuevo (p. ej. si le dio a "Volver a enviar" en Gmail) todavía no está abierto.
    /// </summary>
    public bool ConfirmationOpened
        => ConfirmationOpenedAt is { } openedAt && ConfirmationReceivedAt is { } requestedAt && openedAt >= requestedAt;

    /// <summary>
    /// El token de la parte local de un destinatario, como se guarda: Gmail conserva las mayúsculas con que el
    /// usuario la escribió, y si se le olvidó el guion (k7m2x9p4) igual es su dirección.
    /// </summary>
    public static string TokenOf(string recipient)
    {
        var token = recipient.Split('@')[0].Trim().ToLowerInvariant();
        return token.Length == 8 && !token.Contains('-') ? $"{token[..4]}-{token[4..]}" : token;
    }

    private static string NewToken() => $"{NewPair()}{NewPair()}-{NewPair()}{NewPair()}";

    private static string NewPair()
        => RandomNumberGenerator.GetString(TokenLetters, 1) + RandomNumberGenerator.GetString(TokenDigits, 1);
}
