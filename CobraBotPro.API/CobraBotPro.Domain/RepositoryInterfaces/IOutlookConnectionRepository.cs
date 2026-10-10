using CobraBotPro.Domain.Entities;

namespace CobraBotPro.Domain.RepositoryInterfaces;

public interface IOutlookConnectionRepository
{
    Task<OutlookConnection?> GetForCurrentUserAsync();

    /// <summary>
    /// Busca la conexión sin filtro de usuario: la notificación de Graph llega sin sesión y lo único que la
    /// identifica es el id de la suscripción.
    /// </summary>
    Task<OutlookConnection?> GetBySubscriptionIdAsync(string subscriptionId);

    /// <summary>
    /// Conexiones activas y con acceso de todos los usuarios. Sin filtro de usuario: las recorre el
    /// background service que renueva las suscripciones y recupera los correos perdidos.
    /// </summary>
    Task<IEnumerable<OutlookConnection>> GetActiveAsync();

    Task CreateAsync(OutlookConnection connection);
}
