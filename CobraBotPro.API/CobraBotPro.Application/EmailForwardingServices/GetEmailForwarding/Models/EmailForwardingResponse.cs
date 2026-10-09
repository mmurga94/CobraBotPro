namespace CobraBotPro.Application.EmailForwardingServices.GetEmailForwarding.Models;

public class EmailForwardingResponse
{
    /// <summary>Dirección a la que el usuario reenvía los correos de su banco.</summary>
    public string Address { get; init; } = string.Empty;

    /// <summary>
    /// Lo que va en el campo "De" del filtro de Gmail: los remitentes de los bancos que reconocemos,
    /// para no reenviar nada más.
    /// </summary>
    public string SenderFilter { get; init; } = string.Empty;

    public DateTime? LastEmailReceivedAt { get; init; }

    /// <summary>
    /// Presente desde que Gmail pide confirmar el reenvío hasta que el usuario abre el enlace o llega el
    /// primer correo.
    /// </summary>
    public ForwardingConfirmationResponse? PendingConfirmation { get; init; }
}

public class ForwardingConfirmationResponse
{
    public string? Code { get; init; }
    public string? Url { get; init; }
    public string? RequestedBy { get; init; }
    public DateTime ReceivedAt { get; init; }
}
