using MediatR;

namespace CobraBotPro.Application.OutlookServices.IngestOutlookMessage.RequestAndHandler;

/// <summary>
/// Procesa el correo nuevo que avisó Graph en el buzón del usuario actual y devuelve cuántos gastos
/// pendientes se crearon.
/// </summary>
public class IngestOutlookMessageRequest : IRequest<int>
{
    /// <summary>Id del correo en Graph (inmutable: no cambia si se mueve de carpeta).</summary>
    public string MessageId { get; init; } = string.Empty;
}
