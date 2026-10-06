using System.Text;
using CobraBotPro.Infrastructure.EmailForwardingManagement;
using FluentAssertions;
using MimeKit;

namespace CobraBotPro.Application.Tests.EmailForwardingServices;

/// <summary>El correo crudo tal como lo entrega el Worker de Cloudflare, reenviado por un filtro de Gmail.</summary>
public class InboundEmailReaderTests
{
    [Fact]
    public void AutoForwardedBankEmail_KeepsTheBankAsSenderAndPrefersPlainText()
    {
        var email = InboundEmailReader.Read(Load("""
            X-Forwarded-To: k7f3q9x2m4p8@gastos.ejemplo.com
            X-Forwarded-For: yo@gmail.com k7f3q9x2m4p8@gastos.ejemplo.com
            From: "Servicio de Notificaciones BCP" <notificaciones@notificacionesbcp.com.pe>
            To: yo@gmail.com
            Subject: =?UTF-8?Q?Realizaste_un_consumo_con_tu_Tarjeta_de_D=C3=A9bito_BCP?=
            Date: Sat, 15 Aug 2026 12:10:05 -0500
            Message-ID: <abc123@notificacionesbcp.com.pe>
            MIME-Version: 1.0
            Content-Type: multipart/alternative; boundary="limite"

            --limite
            Content-Type: text/plain; charset="UTF-8"
            Content-Transfer-Encoding: quoted-printable

            Realizaste un consumo de S/ 6.50 con tu Tarjeta de D=C3=A9bito BCP.

            Monto
            S/ 6.50
            --limite
            Content-Type: text/html; charset="UTF-8"

            <p>Esto no se usa</p>
            --limite--
            """));

        email.Id.Should().Be("abc123@notificacionesbcp.com.pe");
        email.From.Should().Contain("notificaciones@notificacionesbcp.com.pe");
        email.Subject.Should().Be("Realizaste un consumo con tu Tarjeta de Débito BCP");
        email.Body.Should().Be("Realizaste un consumo de S/ 6.50 con tu Tarjeta de Débito BCP.\nMonto\nS/ 6.50");
        email.ReceivedAt.Should().Be(new DateTime(2026, 8, 15, 17, 10, 5, DateTimeKind.Utc));
    }

    [Fact]
    public void HtmlOnlyInLatin1_IsReducedToText()
    {
        var email = InboundEmailReader.Read(Load("""
            From: BBVA <procesos@bbva.com.pe>
            Subject: Constancia
            Date: Sat, 15 Aug 2026 12:10:05 -0500
            Message-ID: <x@bbva.com.pe>
            Content-Type: text/html; charset="ISO-8859-1"
            Content-Transfer-Encoding: quoted-printable

            <html><body><p>Pago con tarjeta de d=E9bito</p><table><tr><td>Monto:</td><td>65.80</td></tr></table></body></html>
            """));

        email.Body.Should().Be("Pago con tarjeta de débito\nMonto: 65.80");
    }

    [Fact]
    public void WithoutMessageId_TheSameEmailGetsTheSameId()
    {
        const string raw = """
            From: Yape <notificaciones@yape.pe>
            Subject: Yapeaste
            Date: Sat, 15 Aug 2026 12:10:05 -0500
            Content-Type: text/plain; charset="UTF-8"

            Yapeaste S/ 20.00
            """;

        var first = InboundEmailReader.Read(Load(raw));
        var retry = InboundEmailReader.Read(Load(raw));

        first.Id.Should().HaveLength(64).And.Be(retry.Id);
    }

    private static MimeMessage Load(string raw)
        => MimeMessage.Load(new MemoryStream(Encoding.ASCII.GetBytes(raw.ReplaceLineEndings("\r\n"))));
}
