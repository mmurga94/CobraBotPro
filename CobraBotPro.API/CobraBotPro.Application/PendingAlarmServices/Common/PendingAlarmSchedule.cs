using CobraBotPro.Domain.Entities;

namespace CobraBotPro.Application.PendingAlarmServices.Common;

/// <summary>
/// Cuándo suena la alarma de consumos pendientes: desde la hora que eligió el usuario (en la zona horaria de su
/// teléfono) hasta la medianoche, cada 10 minutos, salvo el día que tocó "Apagar por hoy". Si hay pendientes lo
/// decide quien la hace sonar.
/// </summary>
public static class PendingAlarmSchedule
{
    public static readonly TimeSpan RepeatEvery = TimeSpan.FromMinutes(10);

    // El worker revisa una vez por minuto: con este margen "cada 10 minutos" no se vuelve cada 11.
    private static readonly TimeSpan Tolerance = TimeSpan.FromSeconds(30);

    public static TimeZoneInfo ResolveTimeZone(string? timeZoneId)
    {
        if (timeZoneId is not null && TimeZoneInfo.TryFindSystemTimeZoneById(timeZoneId, out var timeZone))
            return timeZone;
        return TimeZoneInfo.TryFindSystemTimeZoneById(UserSettings.DefaultTimeZone, out var lima) ? lima : TimeZoneInfo.Utc;
    }

    public static bool IsKnownTimeZone(string timeZoneId) => TimeZoneInfo.TryFindSystemTimeZoneById(timeZoneId, out _);

    public static DateTime LocalNow(UserSettings settings, DateTime utcNow)
        => TimeZoneInfo.ConvertTimeFromUtc(DateTime.SpecifyKind(utcNow, DateTimeKind.Utc), ResolveTimeZone(settings.TimeZone));

    public static DateOnly LocalToday(UserSettings settings, DateTime utcNow) => DateOnly.FromDateTime(LocalNow(settings, utcNow));

    /// <summary>Si la alarma tiene que sonar ahora (sin mirar los pendientes). Null si no.</summary>
    public static PendingAlarmRing? Due(UserSettings settings, DateTime utcNow)
    {
        if (!settings.PendingAlarmEnabled) return null;

        var localNow = LocalNow(settings, utcNow);
        var today = DateOnly.FromDateTime(localNow);
        if (TimeOnly.FromDateTime(localNow) < settings.PendingAlarmTime) return null;
        if (settings.PendingAlarmOffOn == today) return null;

        var rangToday = settings.PendingAlarmLastRungAt is { } last && LocalToday(settings, last) == today;
        if (rangToday && utcNow - settings.PendingAlarmLastRungAt!.Value < RepeatEvery - Tolerance) return null;

        return new PendingAlarmRing(today, FirstOfTheDay: !rangToday);
    }
}

public record PendingAlarmRing(DateOnly Today, bool FirstOfTheDay);
