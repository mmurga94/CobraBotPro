namespace CobraBotPro.Application.Services;

/// <summary>
/// Cifra y descifra los refresh tokens de terceros antes de persistirlos.
/// </summary>
public interface ITokenProtector
{
    string Protect(string plaintext);
    string Unprotect(string ciphertext);
}
