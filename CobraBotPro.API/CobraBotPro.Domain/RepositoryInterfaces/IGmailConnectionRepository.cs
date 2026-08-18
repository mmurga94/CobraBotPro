using CobraBotPro.Domain.Entities;

namespace CobraBotPro.Domain.RepositoryInterfaces;

public interface IGmailConnectionRepository
{
    Task<GmailConnection?> GetForCurrentUserAsync();

    /// <summary>
    /// Busca la conexión sin filtro de usuario: el webhook de Pub/Sub llega sin sesión y lo único
    /// que trae es la dirección de correo.
    /// </summary>
    Task<GmailConnection?> GetByEmailAddressAsync(string emailAddress);

    /// <summary>
    /// Conexiones activas de todos los usuarios cuyo watch expira antes de la fecha indicada.
    /// Sin filtro de usuario: lo usa el background service de renovación.
    /// </summary>
    Task<IEnumerable<GmailConnection>> GetExpiringWatchesAsync(DateTime before);

    Task CreateAsync(GmailConnection connection);
}
