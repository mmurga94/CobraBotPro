namespace CobraBotPro.Application.Services;

/// <summary>
/// Cifra y descifra los refresh tokens de terceros antes de persistirlos.
/// </summary>
public interface ITokenProtector
{
    string Protect(string plaintext);

    /// <exception cref="TokenUnreadableException">
    /// Si ya no se puede descifrar (p. ej. se perdieron las claves con las que se cifró).
    /// </exception>
    string Unprotect(string ciphertext);
}

/// <summary>El token guardado ya no se puede descifrar: el usuario tiene que volver a conectar la cuenta.</summary>
public class TokenUnreadableException(string message, Exception innerException) : Exception(message, innerException);
