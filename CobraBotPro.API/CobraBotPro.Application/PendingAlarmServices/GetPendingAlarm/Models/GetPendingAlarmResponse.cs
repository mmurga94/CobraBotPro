namespace CobraBotPro.Application.PendingAlarmServices.GetPendingAlarm.Models;

public class GetPendingAlarmResponse
{
    public bool Enabled { get; init; }

    /// <summary>"HH:mm", hora del teléfono.</summary>
    public string Time { get; init; } = "22:00";

    public string TimeZone { get; init; } = string.Empty;

    /// <summary>Tocó "Apagar por hoy": hoy ya no suena.</summary>
    public bool OffToday { get; init; }
}
