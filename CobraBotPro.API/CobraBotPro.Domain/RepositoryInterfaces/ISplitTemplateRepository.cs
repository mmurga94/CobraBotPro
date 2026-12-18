using CobraBotPro.Domain.Entities;

namespace CobraBotPro.Domain.RepositoryInterfaces;

public interface ISplitTemplateRepository
{
    Task AddAsync(SplitTemplate template);

    /// <summary>Con sus partes y el nombre de cada deudor.</summary>
    Task<IEnumerable<SplitTemplate>> GetAllAsync();

    /// <summary>Con sus partes (para reemplazarlas).</summary>
    Task<SplitTemplate?> GetByIdAsync(int id);

    Task DeleteAsync(int id);
}
