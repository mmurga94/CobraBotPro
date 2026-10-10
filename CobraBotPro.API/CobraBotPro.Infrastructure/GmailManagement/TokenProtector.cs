using System.Security.Cryptography;
using CobraBotPro.Application.Services;
using Microsoft.AspNetCore.DataProtection;

namespace CobraBotPro.Infrastructure.GmailManagement;

/// <summary>
/// Cifra los refresh tokens de Google y de Microsoft antes de guardarlos. Usa Data Protection de ASP.NET;
/// las keys deben persistirse fuera del contenedor o cada redeploy invalida los tokens ya guardados.
/// </summary>
internal class TokenProtector(IDataProtectionProvider provider) : ITokenProtector
{
    // El nombre es de cuando solo existía Gmail: cambiarlo dejaría ilegibles los tokens ya guardados.
    private readonly IDataProtector protector = provider.CreateProtector("GmailRefreshToken");

    public string Protect(string plaintext) => protector.Protect(plaintext);

    public string Unprotect(string ciphertext)
    {
        try
        {
            return protector.Unprotect(ciphertext);
        }
        catch (CryptographicException ex)
        {
            throw new TokenUnreadableException("No se pudo descifrar el token: la clave de Data Protection ya no existe.", ex);
        }
    }
}
