using CobraBotPro.Domain.Common;
using CobraBotPro.Domain.Enums;

namespace CobraBotPro.Domain.Entities;

/// <summary>
/// Token de Expo Push de un dispositivo del usuario. Un usuario puede tener varios.
/// </summary>
public class DeviceToken : IHasUserId
{
    private DeviceToken() { }

    public int Id { get; private set; }

    public Guid UserId { get; set; }

    public string Token { get; private set; } = string.Empty;

    public DevicePlatform Platform { get; private set; }

    public DateTime UpdatedAt { get; private set; }

    /// <summary>
    /// El teléfono hace sonar la alarma de pendientes por su cuenta (iPhone con iOS 26 y el permiso de alarmas):
    /// el servidor no le manda los avisos de cada 10 minutos.
    /// </summary>
    public bool HasOwnAlarm { get; private set; }

    public static DeviceToken Create(string token, DevicePlatform platform, bool hasOwnAlarm = false)
        => new() { Token = token, Platform = platform, HasOwnAlarm = hasOwnAlarm, UpdatedAt = DateTime.UtcNow };

    public void Refresh(DevicePlatform platform, bool hasOwnAlarm = false)
    {
        Platform = platform;
        HasOwnAlarm = hasOwnAlarm;
        UpdatedAt = DateTime.UtcNow;
    }
}
