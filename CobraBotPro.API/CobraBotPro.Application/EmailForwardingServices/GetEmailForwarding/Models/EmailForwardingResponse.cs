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
    /// Presente desde que Gmail pide confirmar el reenvío hasta que llega el primer correo, que prueba que
    /// se confirmó.
    /// </summary>
    public ForwardingConfirmationResponse? PendingConfirmation { get; init; }
}

public class ForwardingConfirmationResponse
{
    public string? Code { get; init; }
    public string? Url { get; init; }
    public string? RequestedBy { get; init; }
    public DateTime ReceivedAt { get; init; }

    /// <summary>Cuándo el usuario abrió el enlace: la app muestra el aviso plegado.</summary>
    public DateTime? OpenedAt { get; init; }
}
