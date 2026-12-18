namespace CobraBotPro.API.DeviceController.Dtos;

public class RegisterDeviceDto
{
    public string Token { get; init; } = string.Empty;
    public string Platform { get; init; } = string.Empty;

    /// <summary>Lo mandan las versiones con la alarma de pendientes; las anteriores no lo mandan (false).</summary>
    public bool HasOwnAlarm { get; init; }
}
