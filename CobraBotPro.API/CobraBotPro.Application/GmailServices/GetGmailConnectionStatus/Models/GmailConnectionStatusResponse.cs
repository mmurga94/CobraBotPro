namespace CobraBotPro.Application.GmailServices.GetGmailConnectionStatus.Models;

public class GmailConnectionStatusResponse
{
    public bool Connected { get; init; }
    public string? EmailAddress { get; init; }
    public bool NeedsReconnect { get; init; }
    public DateTime? ConnectedAt { get; init; }
}
