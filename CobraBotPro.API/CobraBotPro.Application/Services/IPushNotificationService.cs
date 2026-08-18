namespace CobraBotPro.Application.Services;

public interface IPushNotificationService
{
    /// <summary>
    /// Envía una push a todos los dispositivos del usuario actual. Nunca lanza: un fallo de push
    /// no debe tumbar la ingesta que la disparó.
    /// </summary>
    Task SendToCurrentUserAsync(
        string title,
        string body,
        object? data = null,
        int? badge = null,
        CancellationToken cancellationToken = default);
}
