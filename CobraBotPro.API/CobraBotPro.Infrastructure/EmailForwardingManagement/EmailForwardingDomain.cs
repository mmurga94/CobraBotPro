using CobraBotPro.Application.Services;
using Microsoft.Extensions.Configuration;

namespace CobraBotPro.Infrastructure.EmailForwardingManagement;

internal class EmailForwardingDomain(IConfiguration configuration) : IEmailForwardingDomain
{
    private readonly string domain = configuration["EmailForwarding:Domain"] is { } value && !string.IsNullOrWhiteSpace(value)
        ? value.Trim().ToLowerInvariant()
        : throw new InvalidOperationException("EmailForwarding:Domain no configurado");

    public string AddressFor(string token) => $"{token}@{domain}";
}
