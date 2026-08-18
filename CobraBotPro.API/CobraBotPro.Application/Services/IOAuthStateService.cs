namespace CobraBotPro.Application.Services;

/// <summary>
/// El callback de Google llega sin JWT, así que el <c>state</c> es lo único que identifica al
/// usuario. Va firmado para que nadie pueda conectar una cuenta de Gmail a un usuario ajeno.
/// </summary>
public interface IOAuthStateService
{
    string Create(Guid userId);

    /// <summary>Devuelve null si la firma no valida o el state ya expiró.</summary>
    Guid? Validate(string state);
}
