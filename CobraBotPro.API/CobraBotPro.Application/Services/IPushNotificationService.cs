namespace CobraBotPro.Application.Services;

public interface IPushNotificationService
{
    /// <summary>
    /// Envía una push a todos los dispositivos del usuario actual. Nunca lanza: un fallo de push
    /// no debe tumbar la ingesta que la disparó.
    /// </summary>
    /// <param name="categoryId">
    /// Categoría de notificación registrada en la app: define los botones de acción que se muestran.
    /// </param>
    Task SendToCurrentUserAsync(
        string title,
        string body,
        object? data = null,
        int? badge = null,
        string? categoryId = null,
        CancellationToken cancellationToken = default);
}
