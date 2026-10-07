using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using Microsoft.EntityFrameworkCore;

namespace CobraBotPro.Infrastructure.EmailForwardingManagement;

internal class EmailForwardingAddressRepository(CobraBotProDbContext dbContext) : IEmailForwardingAddressRepository
{
    public async Task<EmailForwardingAddress?> GetForCurrentUserAsync()
        => await dbContext.EmailForwardingAddresses.FirstOrDefaultAsync();

    // Sin filtro de usuario: el webhook llega sin sesión y solo trae el destinatario.
    public async Task<EmailForwardingAddress?> GetByTokenAsync(string token)
        => await dbContext.EmailForwardingAddresses
            .IgnoreQueryFilters()
            .FirstOrDefaultAsync(a => a.Token == token);

    public async Task CreateAsync(EmailForwardingAddress address)
        => await dbContext.EmailForwardingAddresses.AddAsync(address);
}
