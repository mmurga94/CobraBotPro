using System.Runtime.InteropServices;

namespace CobraBotPro.Infrastructure.Common;

/// <summary>
/// Hora local del usuario. Los correos traen la fecha en UTC y los bancos la muestran en hora
/// de Lima: un yapeo de las 23:42 llega como 04:42 UTC del día siguiente.
/// </summary>
internal static class PeruTimeZone
{
    private static readonly TimeZoneInfo Zone = TimeZoneInfo.FindSystemTimeZoneById(
        RuntimeInformation.IsOSPlatform(OSPlatform.Windows) ? "SA Pacific Standard Time" : "America/Lima");

    public static DateTime FromUtc(DateTime utc)
        => TimeZoneInfo.ConvertTimeFromUtc(DateTime.SpecifyKind(utc, DateTimeKind.Utc), Zone);

    public static DateTime Today => FromUtc(DateTime.UtcNow);
}
