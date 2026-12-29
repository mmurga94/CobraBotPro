namespace CobraBotPro.Application.Services;

/// <summary>
/// "Guardar" y "Descartar" de la notificación de un consumo se tocan sin abrir la app, a veces horas después, cuando
/// la sesión ya venció. La notificación trae este token firmado, que dice de quién es y qué consumo: solo sirve para
/// resolver ese, mientras siga pendiente.
/// </summary>
public interface IPendingExpenseTokenService
{
    string Create(Guid userId, int pendingExpenseId);

    /// <summary>Null si la firma no valida.</summary>
    PendingExpenseToken? Validate(string token);
}

public record PendingExpenseToken(Guid UserId, int PendingExpenseId);
