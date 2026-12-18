namespace CobraBotPro.Application.Services;

/// <summary>
/// Correo ya leído, venga de la conexión con Outlook o reenviado por el usuario a su dirección.
/// <paramref name="Id"/> lo identifica (el Message-ID) y es el ExternalId del gasto pendiente que genere.
/// <paramref name="Body"/> es el texto que leen las plantillas; <paramref name="Html"/>, el cuerpo HTML original
/// (si lo tiene), para que el usuario vea el correo tal cual al revisar el consumo.
/// </summary>
public record EmailMessage(string Id, string From, string Subject, string Body, DateTime ReceivedAt, string? Html = null);
