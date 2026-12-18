using CobraBotPro.Domain.Entities;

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
    /// <param name="presentedByApp">
    /// En Android se manda como push silenciosa (solo datos, con título, texto y categoría adentro) y la
    /// app arma la notificación: es la única forma de que lleve botones, porque Android pinta él mismo
    /// las push normales cuando la app está en segundo plano, sin botones. En iOS se manda normal.
    /// </param>
    Task SendToCurrentUserAsync(
        string title,
        string body,
        object? data = null,
        int? badge = null,
        string? categoryId = null,
        bool presentedByApp = false,
        CancellationToken cancellationToken = default);

    /// <summary>
    /// La alarma de consumos pendientes, a estos dispositivos. En Android va silenciosa (solo datos) y la app la
    /// hace sonar como alarma, con "Revisar" y "Apagar por hoy" (este usa <see cref="PendingAlarmPush.OffToken"/>).
    /// En iOS va como aviso urgente (pasa el modo No molestar) con el botón "Apagar por hoy". Nunca lanza.
    /// </summary>
    Task SendPendingAlarmAsync(
        IReadOnlyCollection<DeviceToken> devices,
        PendingAlarmPush push,
        CancellationToken cancellationToken = default);
}

public record PendingAlarmPush(string Title, string Body, string OffToken);
