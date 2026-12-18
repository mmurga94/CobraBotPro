namespace CobraBotPro.Application.PendingExpenseServices.GetPendingExpenseEmail.Models;

/// <summary>El correo de un consumo pendiente, para verlo tal cual: el HTML si lo tiene; si no, el texto.</summary>
public class GetPendingExpenseEmailResponse
{
    public string From { get; init; } = string.Empty;
    public string Subject { get; init; } = string.Empty;
    public DateTime ReceivedAt { get; init; }
    public string? Html { get; init; }
    public string Text { get; init; } = string.Empty;
}
