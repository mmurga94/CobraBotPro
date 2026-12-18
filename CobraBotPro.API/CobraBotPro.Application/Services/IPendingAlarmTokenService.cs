namespace CobraBotPro.Application.Services;

/// <summary>
/// El botón "Apagar por hoy" de la alarma de Android le avisa al servidor sin abrir la app, así que no tiene la
/// sesión: la alarma trae este token firmado, que dice de quién es y de qué día (local).
/// </summary>
public interface IPendingAlarmTokenService
{
    string Create(Guid userId, DateOnly day);

    /// <summary>Null si la firma no valida.</summary>
    PendingAlarmToken? Validate(string token);
}

public record PendingAlarmToken(Guid UserId, DateOnly Day);
