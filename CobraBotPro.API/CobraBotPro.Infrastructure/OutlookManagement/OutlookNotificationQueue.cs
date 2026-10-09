using System.Threading.Channels;

namespace CobraBotPro.Infrastructure.OutlookManagement;

/// <summary>
/// Un correo nuevo (<paramref name="MessageId"/>) o un aviso de ciclo de vida de la suscripción
/// (<paramref name="LifecycleEvent"/>).
/// </summary>
public record OutlookNotification(string SubscriptionId, string? MessageId, string? LifecycleEvent);

/// <summary>
/// Notificaciones de Graph ya validadas, a la espera del <see cref="OutlookNotificationWorker"/>. Graph exige
/// respuesta en 3 segundos y procesar un correo puede tardar más (bajarlo, parsearlo, a veces el LLM), así que
/// el webhook solo encola. Vive en memoria: si el contenedor se reinicia, lo encolado lo recupera la
/// sincronización que corre al arrancar.
/// </summary>
public class OutlookNotificationQueue
{
    private readonly Channel<OutlookNotification> channel =
        Channel.CreateUnbounded<OutlookNotification>(new UnboundedChannelOptions { SingleReader = true });

    public void Enqueue(OutlookNotification notification) => channel.Writer.TryWrite(notification);

    public IAsyncEnumerable<OutlookNotification> ReadAllAsync(CancellationToken cancellationToken)
        => channel.Reader.ReadAllAsync(cancellationToken);
}
