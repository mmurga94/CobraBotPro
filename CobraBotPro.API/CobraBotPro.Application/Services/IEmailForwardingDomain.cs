namespace CobraBotPro.Application.Services;

/// <summary>Dominio de Cloudflare Email Routing donde viven las direcciones de reenvío de los usuarios.</summary>
public interface IEmailForwardingDomain
{
    /// <summary>Dirección completa para un token, p. ej. <c>k7f3q9x2m4p8@gastos.midominio.com</c>.</summary>
    string AddressFor(string token);
}
