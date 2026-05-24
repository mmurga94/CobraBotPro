namespace CobraBotPro.Application.Services;

public interface IUserDataEraser
{
    Task EraseCurrentUserDataAsync(CancellationToken cancellationToken = default);
}
