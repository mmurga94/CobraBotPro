namespace CobraBotPro.Application.OutlookServices.GetOutlookConnectionStatus.Models;

public class OutlookConnectionStatusResponse
{
    public bool Connected { get; init; }
    public string? EmailAddress { get; init; }
    public bool NeedsReconnect { get; init; }
    public DateTime? ConnectedAt { get; init; }
}
