using CobraBotPro.Domain.Entities;

namespace CobraBotPro.Domain.RepositoryInterfaces;

public interface IEmailForwardingAddressRepository
{
    Task<EmailForwardingAddress?> GetForCurrentUserAsync();

    /// <summary>
    /// Busca la dirección sin filtro de usuario: el correo reenviado llega sin sesión y lo único que
    /// lo identifica es el token del destinatario.
    /// </summary>
    Task<EmailForwardingAddress?> GetByTokenAsync(string token);

    Task CreateAsync(EmailForwardingAddress address);
}
