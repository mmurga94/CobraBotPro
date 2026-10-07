namespace CobraBotPro.Application.Services;

/// <summary>
/// Correo ya leído, venga de la conexión con Gmail o reenviado por el usuario a su dirección.
/// <paramref name="Id"/> lo identifica en su fuente (el id de Gmail o el Message-ID) y es el
/// ExternalId del gasto pendiente que genere.
/// </summary>
public record EmailMessage(string Id, string From, string Subject, string Body, DateTime ReceivedAt);
