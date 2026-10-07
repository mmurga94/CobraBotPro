using CobraBotPro.Application.EmailForwardingServices.Common;
using CobraBotPro.Application.Services;
using FluentAssertions;

namespace CobraBotPro.Application.Tests.EmailForwardingServices;

/// <summary>
/// Cuerpos de correos reenviados con "Reenviar" desde cada cliente, como los deja EmailBodyExtractor.
/// </summary>
public class ManualForwardTests
{
    private const string BcpBody = """
        Hola Nombre Apellido,
        Realizaste un consumo de S/ 6.50 con tu Tarjeta de Débito BCP en IKF 000 CIUDAD 00.
        Monto
        Total del consumo
        S/ 6.50
        """;

    [Fact]
    public void Gmail_English()
    {
        var result = ManualForward.Unwrap(Forward("Fwd: Realizaste un consumo", $"""
            ---------- Forwarded message ---------
            From: Servicio de Notificaciones BCP <notificaciones@notificacionesbcp.com.pe>
            Date: Sat, Aug 15, 2026 at 12:10 PM
            Subject: Realizaste un consumo con tu Tarjeta de Débito BCP - Servicio de Notificaciones BCP
            To: <yo@gmail.com>
            {BcpBody}
            """));

        result.From.Should().Be("Servicio de Notificaciones BCP <notificaciones@notificacionesbcp.com.pe>");
        result.Subject.Should().Be("Realizaste un consumo con tu Tarjeta de Débito BCP - Servicio de Notificaciones BCP");
        result.Body.Should().Be(BcpBody.ReplaceLineEndings("\n"));
        result.Id.Should().Be("<fwd@mail.gmail.com>");
    }

    [Fact]
    public void Gmail_Spanish_WithBoldMarkersAndTheUsersOwnNote()
    {
        var result = ManualForward.Unwrap(Forward("Fwd: Realizaste un consumo", $"""
            Este es de ayer
            ---------- Forwarded message ---------
            De: *Servicio de Notificaciones BCP* <notificaciones@notificacionesbcp.com.pe>
            Date: sáb, 15 ago 2026 a las 12:10
            Subject: Realizaste un consumo con tu Tarjeta de Débito BCP
            To: <yo@gmail.com>
            {BcpBody}
            """));

        result.From.Should().Be("Servicio de Notificaciones BCP <notificaciones@notificacionesbcp.com.pe>");
        result.Subject.Should().Be("Realizaste un consumo con tu Tarjeta de Débito BCP");
        result.Body.Should().StartWith("Hola Nombre Apellido,");
    }

    [Fact]
    public void Outlook_Spanish()
    {
        var result = ManualForward.Unwrap(Forward("RV: Constancia de pago", """
            ________________________________
            De: BBVA <procesos@bbva.com.pe>
            Enviado: sábado, 15 de agosto de 2026 12:10
            Para: Yo <yo@outlook.com>
            Asunto: Constancia de pago de servicios
            Comercio: LUZ DEL SUR
            Monto: 65.80
            """));

        result.From.Should().Be("BBVA <procesos@bbva.com.pe>");
        result.Subject.Should().Be("Constancia de pago de servicios");
        result.Body.Should().Be("Comercio: LUZ DEL SUR\nMonto: 65.80");
    }

    [Fact]
    public void AppleMail()
    {
        var result = ManualForward.Unwrap(Forward("Fwd: Yapeaste", """
            Begin forwarded message:
            From: Yape <notificaciones@yape.pe>
            Subject: Yapeaste S/ 20.00
            Date: 15 August 2026 at 12:10:00 GMT-5
            To: yo@icloud.com
            Nombre del Beneficiario: Ana Perez
            """));

        result.From.Should().Be("Yape <notificaciones@yape.pe>");
        result.Subject.Should().Be("Yapeaste S/ 20.00");
        result.Body.Should().Be("Nombre del Beneficiario: Ana Perez");
    }

    [Fact]
    public void WithoutForwardedBlock_StaysTheSame()
    {
        var email = Forward("Hola", "Te escribo de: yo@gmail.com\nNos vemos");

        ManualForward.Unwrap(email).Should().BeSameAs(email);
    }

    [Fact]
    public void FromLineWithoutSubject_IsNotAForwardedBlock()
    {
        var email = Forward("Consulta", "De: soporte@banco.com.pe\nFecha: 15/08/2026\nGracias");

        ManualForward.Unwrap(email).Should().BeSameAs(email);
    }

    private static EmailMessage Forward(string subject, string body)
        => new("<fwd@mail.gmail.com>", "Yo <yo@gmail.com>", subject, body.ReplaceLineEndings("\n").Trim(), DateTime.UtcNow);
}
