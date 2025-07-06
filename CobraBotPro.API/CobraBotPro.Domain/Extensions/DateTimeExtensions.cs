namespace CobraBotPro.Domain.Extensions;

public static class DateTimeExtensions
{
    public static DateTime EnsureUtc(this DateTime dateTime)
    {
        return dateTime.Kind == DateTimeKind.Utc 
            ? dateTime 
            : dateTime.ToUniversalTime();
    }

    public static DateTime? EnsureUtc(this DateTime? dateTime)
    {
        return dateTime?.EnsureUtc();
    }
}