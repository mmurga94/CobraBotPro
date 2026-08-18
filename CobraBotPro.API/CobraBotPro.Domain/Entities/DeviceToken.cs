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

    public static DeviceToken Create(string token, DevicePlatform platform)
        => new() { Token = token, Platform = platform, UpdatedAt = DateTime.UtcNow };

    public void Refresh(DevicePlatform platform)
    {
        Platform = platform;
        UpdatedAt = DateTime.UtcNow;
    }
}
