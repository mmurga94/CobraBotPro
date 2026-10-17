using System.Net;
using System.Text;
using System.Text.RegularExpressions;
using CobraBotPro.Application.Services;

namespace CobraBotPro.Application.EmailForwardingServices.SendSetupSteps;

/// <summary>
/// El correo con los 4 pasos para conectar Gmail, con sus capturas: el usuario lo abre en la computadora y lo sigue
/// ahí. Es la guía web (MisGastosDiarios.Landing/conectar-gmail.html) hecha correo, y las capturas son las de la
/// landing. La dirección de Cerdito va una sola vez, en el paso donde se pega (1.5), para copiarla ahí mismo; los
/// correos de los bancos, en el 3.2, salen de las plantillas.
/// </summary>
public static partial class SetupStepsEmail
{
    public const string Subject = "Cerdito: cómo conectar tu Gmail";

    private const string ImagesUrl = "https://www.cerdito.app/assets/gmail/";

    // El ancho del contenido: las capturas más anchas se achican a esto.
    private const int ContentWidth = 512;

    private const string Lead =
        "Así Gmail le reenvía a Cerdito los avisos de consumo de tu banco, y tus gastos se anotan solos. Hazlo en la " +
        "computadora, con el celular a la mano: el paso 2 es en el celular. Toma unos 3 minutos.";

    private const string IdentityCheck =
        "📱 A veces Gmail pide confirmar que eres tú: en la computadora te muestra un número. Abre Gmail en tu " +
        "celular, confirma que eres tú y toca ese mismo número.";

    // Sin JavaScript no hay botón «Copiar»: con triple clic se selecciona el recuadro entero.
    private const string HowToCopy = "Haz triple clic sobre el recuadro para seleccionarlo y cópialo con Ctrl+C (⌘C en Mac).";

    public static OutgoingEmail For(string to, string address, IEnumerable<string> senderDomains)
    {
        var steps = Steps(address, string.Join(" OR ", senderDomains));
        return new OutgoingEmail(to, Subject, Html(steps), Text(steps));
    }

    /// <param name="Intro">Los textos pueden llevar <c>&lt;strong&gt;</c>: el texto plano lo quita.</param>
    private sealed record Step(string Where, string Title, Substep[] Substeps, string? Intro = null, string? Warning = null);

    private sealed record Substep(string Text, Shot? Shot = null, Copy? Copy = null, string? Note = null);

    private sealed record Shot(string File, int Width, string Alt);

    /// <param name="IsAddress">La dirección va en grande, con lo que es solo suyo más grande (como en la app).</param>
    private sealed record Copy(string Value, bool IsAddress);

    private static Step[] Steps(string address, string senderFilter) =>
    [
        new("💻 En la computadora", "Agrega tu dirección de Cerdito en Gmail",
        [
            new("En Gmail, haz clic en <strong>⚙</strong>, arriba a la derecha.",
                new("gmail-settings-gear.png", 418, "El ícono de configuración de Gmail")),
            new("Haz clic en <strong>«Ver toda la configuración»</strong>.",
                new("gmail-see-all-settings.png", 335, "El botón Ver toda la configuración")),
            new("Entra a <strong>«Reenvío y correo POP/IMAP»</strong>.",
                new("gmail-forwarding-tab.png", 540, "La pestaña Reenvío y correo POP/IMAP")),
            new("Haz clic en <strong>«Agregar una dirección de reenvío»</strong>.",
                new("gmail-add-forwarding-address.png", 510, "El botón Agregar una dirección de reenvío")),
            new("<strong>Pega tu dirección de Cerdito</strong>, tal cual y con el guion del medio, y haz clic en " +
                $"<strong>«Siguiente»</strong>. {HowToCopy}",
                new("gmail-add-forwarding-dialog.png", 572, "La ventana para pegar la dirección de reenvío"),
                new(address, IsAddress: true)),
            new("Acepta los avisos que muestra Gmail («Continuar» y «Aceptar»).", Note: IdentityCheck),
        ]),
        new("📱 En el celular", "Confirma el reenvío desde Cerdito",
        [
            new("En unos segundos te llega esta notificación de Cerdito: <strong>tócala</strong>.",
                new("cerdito-confirm-notification.jpg", 450, "La notificación de Cerdito que pide confirmar el reenvío"),
                Note: "¿No te llegó? Abre Cerdito, entra a <strong>Sincronizar correo</strong> (en el menú) y presiona " +
                      "<strong>«Continuar vinculando»</strong>. Ahí recién presiona el botón del siguiente paso."),
            new("Toca <strong>«Confirmar el reenvío»</strong>.",
                new("cerdito-confirm-button.png", 380, "El botón Confirmar el reenvío en Cerdito")),
            new("En la página de Google, toca <strong>«Confirmar»</strong>.",
                new("google-confirm-forwarding.png", 415, "El botón Confirmar en la página de Google")),
            new("Listo: verás que Gmail ya puede reenviarle a Cerdito.",
                new("google-confirm-success.png", 415, "El mensaje de Google de que se confirmó el reenvío")),
        ],
        Warning: "Vuelve a la computadora y <strong>actualiza Gmail</strong> (tecla F5). No actives nada más en esa " +
                 "pantalla de Gmail: en el paso 3 eliges que a Cerdito le lleguen solo los correos de tu banco."),
        new("💻 En la computadora", "Reenvía a Cerdito los correos de tu banco",
        [
            new("En Gmail, haz clic en el <strong>ícono de opciones</strong> de la barra de búsqueda, a la derecha.",
                new("gmail-search-options.png", 440, "El ícono de opciones de búsqueda de Gmail")),
            new("En el primer campo, <strong>«De»</strong>, <strong>pega los correos de los bancos</strong> tal cual " +
                "aparecen, sin cambiar nada y con los «OR» (así Gmail entiende que sirve cualquiera), y no escribas " +
                $"nada en los demás campos. {HowToCopy}",
                new("gmail-filter-from.png", 720, "El campo De de la búsqueda de Gmail"),
                new(senderFilter, IsAddress: false)),
            new("Haz clic en <strong>«Crear filtro»</strong>, abajo, al lado de «Buscar».",
                new("gmail-filter-create.png", 720, "El botón Crear filtro")),
            new("Marca la casilla <strong>«Reenviar a»</strong> y, en la lista, elige <strong>tu dirección de " +
                "Cerdito</strong>.",
                new("gmail-filter-forward-to.png", 640, "La opción Reenviar a con la dirección de Cerdito")),
            new("Haz clic otra vez en <strong>«Crear filtro»</strong>.",
                new("gmail-filter-save.png", 723, "El botón Crear filtro para guardar"),
                Note: IdentityCheck),
        ],
        Intro: "Aquí le dices a Gmail que le pase a Cerdito solo los correos de los bancos, y ninguno más. Gmail a " +
               "esto lo llama «filtro»: por eso los botones dicen «Crear filtro»."),
        new("🎉 Listo", "Tu cuenta está conectada", [],
        Intro: "Cuando te llegue el próximo correo de un consumo de tu banco, Cerdito te enviará una notificación " +
               "para que lo revises."),
    ];

    private static string Html(Step[] steps)
    {
        var html = new StringBuilder();
        html.Append($"""
            <!doctype html>
            <html lang="es">
            <body style="margin:0;padding:0;background:#f3f4f6;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f4f6;">
            <tr><td align="center" style="padding:24px 12px;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:{ContentWidth + 48}px;background:#ffffff;border-radius:12px;font-family:-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#111827;">
            <tr><td style="padding:28px 24px 0;">
            <h1 style="margin:0;font-size:22px;line-height:30px;">Conecta tu Gmail en 4 pasos</h1>
            <p style="margin:8px 0 0;font-size:15px;line-height:22px;color:#374151;">{Lead}</p>
            </td></tr>
            """);

        foreach (var (step, number) in steps.Select((s, i) => (s, i + 1)))
        {
            html.Append($"""
                <tr><td style="padding:32px 24px 0;">
                <div style="border-top:1px solid #e5e7eb;padding-top:24px;font-size:13px;font-weight:700;color:#6d28d9;">{step.Where}</div>
                <h2 style="margin:6px 0 0;font-size:19px;line-height:26px;">{number}. {step.Title}</h2>
                """);
            if (step.Intro is not null)
                html.Append($"""<p style="margin:10px 0 0;font-size:15px;line-height:22px;">{step.Intro}</p>""");
            html.Append("</td></tr>");

            foreach (var (substep, subnumber) in step.Substeps.Select((s, i) => (s, i + 1)))
            {
                html.Append($"""
                    <tr><td style="padding:20px 24px 0;">
                    <p style="margin:0;font-size:15px;line-height:22px;"><strong style="color:#6d28d9;">{number}.{subnumber}</strong>&nbsp; {substep.Text}</p>
                    """);
                if (substep.Copy is { } copy)
                    html.Append(CopyBox(copy));
                if (substep.Shot is { } shot)
                    html.Append($"""<img src="{ImagesUrl}{shot.File}" width="{Math.Min(shot.Width, ContentWidth)}" alt="{shot.Alt}" style="display:block;margin-top:12px;max-width:100%;height:auto;border:1px solid #e5e7eb;border-radius:8px;">""");
                if (substep.Note is not null)
                    html.Append($"""<p style="margin:12px 0 0;padding:10px 12px;border-radius:8px;background:#f3f4f6;font-size:14px;line-height:20px;color:#374151;">{substep.Note}</p>""");
                html.Append("</td></tr>");
            }

            if (step.Warning is not null)
                html.Append($"""<tr><td style="padding:20px 24px 0;"><p style="margin:0;padding:12px;border-radius:8px;background:#fef3c7;font-size:14px;line-height:20px;color:#78350f;">{step.Warning}</p></td></tr>""");
        }

        html.Append("""
            <tr><td style="padding:28px 24px;"></td></tr>
            </table>
            </td></tr>
            </table>
            </body>
            </html>
            """);
        return html.ToString();
    }

    /// <summary>El valor solo en su recuadro, para que el triple clic seleccione eso y nada más.</summary>
    private static string CopyBox(Copy copy)
    {
        const string box = "margin-top:12px;padding:14px;border:2px solid #7c3aed;border-radius:10px;background:#f5f3ff;color:#111827;word-break:break-all;";
        if (!copy.IsAddress)
            return $"""<div style="{box}font-family:Menlo,Consolas,monospace;font-size:13px;line-height:20px;">{WebUtility.HtmlEncode(copy.Value)}</div>""";

        var at = copy.Value.IndexOf('@');
        return $"""<div style="{box}text-align:center;"><span style="font-size:28px;font-weight:800;letter-spacing:1px;">{WebUtility.HtmlEncode(copy.Value[..at])}</span><span style="font-size:18px;font-weight:600;">{WebUtility.HtmlEncode(copy.Value[at..])}</span></div>""";
    }

    private static string Text(Step[] steps)
    {
        var text = new StringBuilder();
        text.AppendLine("Conecta tu Gmail en 4 pasos").AppendLine().AppendLine(Lead);

        foreach (var (step, number) in steps.Select((s, i) => (s, i + 1)))
        {
            text.AppendLine().AppendLine("━━━━━━━━━━━━━━━━━━━━")
                .AppendLine($"PASO {number} · {step.Where}")
                .AppendLine(step.Title);
            if (step.Intro is not null)
                text.AppendLine().AppendLine(Plain(step.Intro));

            foreach (var (substep, subnumber) in step.Substeps.Select((s, i) => (s, i + 1)))
            {
                // En texto plano no hay recuadro que seleccionar: se copia la línea.
                text.AppendLine().AppendLine($"{number}.{subnumber} {Plain(substep.Text.Replace(HowToCopy, string.Empty)).TrimEnd()}");
                if (substep.Copy is { } copy)
                    text.AppendLine().AppendLine($"    {copy.Value}").AppendLine();
                if (substep.Note is not null)
                    text.AppendLine($"    {Plain(substep.Note)}");
            }

            if (step.Warning is not null)
                text.AppendLine().AppendLine($"⚠ {Plain(step.Warning)}");
        }

        return text.ToString().ReplaceLineEndings("\n");
    }

    private static string Plain(string html) => WebUtility.HtmlDecode(TagRegex().Replace(html, string.Empty));

    [GeneratedRegex("<[^>]+>")]
    private static partial Regex TagRegex();
}
