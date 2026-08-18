using CobraBotPro.Application.Services;
using Microsoft.AspNetCore.DataProtection;

namespace CobraBotPro.Infrastructure.GmailManagement;

/// <summary>
/// Cifra el refresh token de Google antes de guardarlo. Usa Data Protection de ASP.NET; las keys
/// deben persistirse fuera del contenedor o cada redeploy invalida los tokens ya guardados.
/// </summary>
internal class TokenProtector(IDataProtectionProvider provider) : ITokenProtector
{
    private readonly IDataProtector protector = provider.CreateProtector("GmailRefreshToken");

    public string Protect(string plaintext) => protector.Protect(plaintext);

    public string Unprotect(string ciphertext) => protector.Unprotect(ciphertext);
}
