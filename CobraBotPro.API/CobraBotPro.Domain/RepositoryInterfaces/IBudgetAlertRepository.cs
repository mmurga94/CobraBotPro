using CobraBotPro.Domain.Entities;

namespace CobraBotPro.Domain.RepositoryInterfaces;

public interface IBudgetAlertRepository
{
    /// <summary>Los avisos ya mandados del mes que empieza en <paramref name="monthStart"/> y de la semana que empieza en <paramref name="weekStart"/>.</summary>
    Task<IEnumerable<BudgetAlert>> GetForPeriodsAsync(DateOnly monthStart, DateOnly weekStart);

    /// <summary>
    /// Guarda el aviso al instante, sin pasar por el SaveChanges de la request. Devuelve false si ya estaba: así dos
    /// gastos guardados a la vez no mandan el mismo aviso dos veces.
    /// </summary>
    Task<bool> TryAddAsync(BudgetAlert alert);
}
