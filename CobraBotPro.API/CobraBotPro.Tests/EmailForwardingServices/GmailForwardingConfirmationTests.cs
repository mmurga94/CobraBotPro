using CobraBotPro.Application.EmailForwardingServices.Common;
using CobraBotPro.Application.Services;
using FluentAssertions;

namespace CobraBotPro.Application.Tests.EmailForwardingServices;

/// <summary>
/// El cuerpo en inglés sigue al de un correo real de Gmail; el de español, la misma estructura. Los
/// cuerpos ya vienen como los deja EmailBodyExtractor: sin líneas en blanco.
/// </summary>
public class GmailForwardingConfirmationTests
{
    private const string Link =
        "https://mail-settings.google.com/mail/vf-%5BANGjdJ8Kq3x%5D-k7f3q9x2m4p8%40gastos.ejemplo.com-tlr-t_CzO98AcGQ6rYB1Njn";

    [Fact]
    public void English_ReadsCodeLinkAndRequestingAccount()
    {
        var result = GmailForwardingConfirmation.TryParse(Email(
            "Gmail Team <forwarding-noreply@google.com>",
            "(#593872831) Gmail Forwarding Confirmation - Receive Mail from yo.123@gmail.com",
            $"""
            yo.123@gmail.com has requested to automatically forward mail to your email
            address k7f3q9x2m4p8@gastos.ejemplo.com.
            Confirmation code: 593872831
            To allow yo.123@gmail.com to automatically forward mail to your address,
            please click the link below to confirm the request:
            {Link}
            If you click the link and it appears to be broken, please copy and paste it
            into a new browser window. If you aren't able to access the link, you
            can send the confirmation code
            593872831 to yo.123@gmail.com.
            """));

        result.Should().Be(new GmailForwardingConfirmation("593872831", Link, "yo.123@gmail.com"));
    }

    [Fact]
    public void Spanish_ReadsTheCodeLine()
    {
        var result = GmailForwardingConfirmation.TryParse(Email(
            "Equipo de Gmail <forwarding-noreply@google.com>",
            "(n.º 48213907) Confirmación de reenvío de Gmail: recibir correo de yo@gmail.com",
            $"""
            yo@gmail.com ha solicitado reenviar automáticamente correo a tu dirección
            k7f3q9x2m4p8@gastos.ejemplo.com.
            Código de confirmación: 48213907
            Para permitir que yo@gmail.com reenvíe automáticamente correo a tu dirección, haz clic en el enlace
            siguiente para confirmar la solicitud:
            {Link}
            """));

        result.Should().Be(new GmailForwardingConfirmation("48213907", Link, "yo@gmail.com"));
    }

    [Fact]
    public void WithoutCodeLine_TakesTheCodeFromTheSubject()
    {
        var result = GmailForwardingConfirmation.TryParse(Email(
            "forwarding-noreply@google.com",
            "(#593872831) Gmail Forwarding Confirmation - Receive Mail from yo@gmail.com",
            $"Confirm here: {Link}"));

        result!.Code.Should().Be("593872831");
    }

    [Fact]
    public void BankEmail_IsNotAConfirmation()
    {
        var result = GmailForwardingConfirmation.TryParse(Email(
            "Servicio de Notificaciones BCP <notificaciones@notificacionesbcp.com.pe>",
            "Realizaste un consumo con tu Tarjeta de Débito BCP",
            "Realizaste un consumo de S/ 6.50 con tu Tarjeta de Débito BCP en IKF 000 CIUDAD 00."));

        result.Should().BeNull();
    }

    [Fact]
    public void VerificationLinkFromSomeoneElse_IsNotAConfirmation()
    {
        // Cualquiera que conozca la dirección puede mandarle un correo con un enlace así.
        var result = GmailForwardingConfirmation.TryParse(Email(
            "Gmail Team <forwarding-noreply@gmail-soporte.com>",
            "(#593872831) Gmail Forwarding Confirmation",
            $"Confirmation code: 593872831\n{Link}"));

        result.Should().BeNull();
    }

    [Theory]
    [InlineData("https://evil-google.com/mail/vf-x")]
    [InlineData("https://mail.google.com.evil.com/mail/vf-x")]
    public void LinkOutsideGoogle_IsNotAConfirmation(string link)
    {
        // El enlace se muestra en la app para que el usuario lo abra: no puede llevar a otro sitio.
        var result = GmailForwardingConfirmation.TryParse(Email(
            "Gmail Team <forwarding-noreply@google.com>",
            "(#593872831) Gmail Forwarding Confirmation",
            $"Confirmation code: 593872831\n{link}"));

        result.Should().BeNull();
    }

    private static EmailMessage Email(string from, string subject, string body)
        => new("<id@mail.gmail.com>", from, subject, body.ReplaceLineEndings("\n"), DateTime.UtcNow);
}
