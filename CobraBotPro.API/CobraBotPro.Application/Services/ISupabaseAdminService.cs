namespace CobraBotPro.Application.Services;

public interface ISupabaseAdminService
{
    Task DeleteAuthUserAsync(Guid userId, CancellationToken cancellationToken = default);
}
