using MediatR;

namespace CobraBotPro.Application.OutlookServices.SyncOutlookInbox.RequestAndHandler;

/// <summary>
/// Mantiene viva la suscripción de Graph (la renueva, y con eso la vuelve a autorizar) y recupera los correos
/// del banco que no llegaron a notificarse. Lo disparan los avisos de ciclo de vida de Graph, la app al volver
/// a primer plano y el servicio de renovación del servidor. Devuelve cuántos gastos pendientes se crearon.
/// </summary>
public class SyncOutlookInboxRequest : IRequest<int>
{
    /// <summary>Graph avisó que borró la suscripción: no se intenta renovarla, se crea otra.</summary>
    public bool RecreateSubscription { get; init; }

    /// <summary>Qué hacer ante cada aviso de ciclo de vida de la suscripción. Null si no es uno conocido.</summary>
    public static SyncOutlookInboxRequest? ForLifecycleEvent(string lifecycleEvent) => lifecycleEvent switch
    {
        // Graph pide volver a autorizar más o menos cada hora, cuando vence el access token con que se creó o
        // renovó la suscripción. Si no se hace, deja de entregar notificaciones.
        "reauthorizationRequired" => new SyncOutlookInboxRequest(),
        "subscriptionRemoved" => new SyncOutlookInboxRequest { RecreateSubscription = true },
        // Graph no pudo entregar algunas notificaciones (p. ej. porque nuestro endpoint tardó en responder).
        "missed" => new SyncOutlookInboxRequest(),
        _ => null,
    };
}
