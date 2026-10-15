using System.Net;
using CobraBotPro.Application.Services;

namespace CobraBotPro.Application.EmailForwardingServices.SendSetupSteps;

/// <summary>
/// El correo con los pasos para conectar Gmail. Trae solo lo que es de cada usuario, su dirección de Cerdito, sola y
/// en grande, y el enlace a la guía web (MisGastosDiarios.Landing/conectar-gmail.html), que tiene los pasos con
/// imágenes y los correos de los bancos. La guía no muestra la dirección: el paso 1.5 dice que está en este correo
/// y en la app. Si cambia cómo se ve acá, se cambia allá.
/// </summary>
public static class SetupStepsEmail
{
    public const string Subject = "Cerdito: cómo conectar tu Gmail";

    public const string GuideUrl = "https://www.cerdito.app/conectar-gmail.html";

    public static OutgoingEmail For(string to, string address)
    {
        // Lo que es solo suyo, más grande: es lo que se escribe mal (como en la app).
        var at = address.IndexOf('@');
        var token = WebUtility.HtmlEncode(address[..at]);
        var domain = WebUtility.HtmlEncode(address[at..]);

        var html = $"""
            <!doctype html>
            <html lang="es">
            <body style="margin:0;padding:0;background:#f3f4f6;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f4f6;">
            <tr><td align="center" style="padding:24px 12px;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:12px;font-family:-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#111827;">
            <tr><td style="padding:28px 24px 8px;font-size:18px;font-weight:700;line-height:26px;">Conecta tu Gmail con Cerdito desde la computadora.</td></tr>
            <tr><td style="padding:16px 24px;">
            <div style="border:2px solid #7c3aed;border-radius:12px;padding:18px 12px;text-align:center;background:#f5f3ff;">
            <div style="font-size:12px;font-weight:700;letter-spacing:1px;color:#6d28d9;">TU DIRECCIÓN DE CERDITO</div>
            <div style="margin-top:10px;color:#111827;word-break:break-all;"><span style="font-size:30px;font-weight:800;letter-spacing:1px;">{token}</span><span style="font-size:18px;font-weight:600;">{domain}</span></div>
            </div>
            </td></tr>
            <tr><td style="padding:8px 24px;font-size:15px;line-height:22px;">La pegas en Gmail en el paso 1. Sigue los pasos, con imágenes, aquí:</td></tr>
            <tr><td style="padding:12px 24px 8px;"><a href="{GuideUrl}" style="display:inline-block;background:#0A84FF;color:#ffffff;text-decoration:none;font-weight:700;font-size:15px;padding:12px 22px;border-radius:10px;">Ver los pasos</a></td></tr>
            <tr><td style="padding:4px 24px 28px;font-size:12px;color:#6b7280;word-break:break-all;">{GuideUrl}</td></tr>
            </table>
            </td></tr>
            </table>
            </body>
            </html>
            """;

        const string rule = "━━━━━━━━━━━━━━━━━━━━";
        var text = string.Join('\n',
            "Conecta tu Gmail con Cerdito desde la computadora.",
            "",
            rule,
            "TU DIRECCIÓN DE CERDITO",
            "",
            address,
            rule,
            "",
            "La pegas en Gmail en el paso 1. Sigue los pasos, con imágenes, aquí:",
            GuideUrl);

        return new OutgoingEmail(to, Subject, html, text);
    }
}
