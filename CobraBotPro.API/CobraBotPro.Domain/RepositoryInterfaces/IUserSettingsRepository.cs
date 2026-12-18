using CobraBotPro.Domain.Entities;

namespace CobraBotPro.Domain.RepositoryInterfaces;

public interface IUserSettingsRepository
{
    Task<UserSettings?> GetByUserIdAsync();
    Task<UserSettings> CreateAsync(UserSettings settings);

    /// <summary>De todos los usuarios: los que tienen la alarma de pendientes prendida y la suscripción activa.</summary>
    Task<IReadOnlyList<Guid>> GetUserIdsWithPendingAlarmAsync();
}
