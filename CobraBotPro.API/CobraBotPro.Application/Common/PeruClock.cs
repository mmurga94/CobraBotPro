using System.Runtime.InteropServices;

namespace CobraBotPro.Application.Common;

/// <summary>La fecha de hoy en Perú: la que ven los usuarios en la app, no la del servidor (UTC).</summary>
public static class PeruClock
{
    private static readonly TimeZoneInfo TimeZone = TimeZoneInfo.FindSystemTimeZoneById(
        RuntimeInformation.IsOSPlatform(OSPlatform.Windows) ? "SA Pacific Standard Time" : "America/Lima");

    public static DateOnly Today => DateOnly.FromDateTime(TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, TimeZone));
}
