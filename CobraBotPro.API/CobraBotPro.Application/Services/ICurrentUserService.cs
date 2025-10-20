namespace CobraBotPro.Application.Services;

public interface ICurrentUserService
{
    Guid GetCurrentUserId();

    IDisposable BeginUserScope(Guid userId);
}
