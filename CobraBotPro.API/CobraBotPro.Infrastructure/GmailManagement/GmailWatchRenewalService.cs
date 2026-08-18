using CobraBotPro.Application.Services;
using CobraBotPro.Domain.RepositoryInterfaces;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace CobraBotPro.Infrastructure.GmailManagement;

/// <summary>
/// Gmail caduca el users.watch a los 7 días. Sin renovarlo dejan de llegar notificaciones en
/// silencio, así que se revisa dos veces al día y se renueva lo que esté por vencer.
/// </summary>
public class GmailWatchRenewalService(
    IServiceScopeFactory scopeFactory,
    ILogger<GmailWatchRenewalService> logger) : BackgroundService
{
    private static readonly TimeSpan Interval = TimeSpan.FromHours(12);
    private static readonly TimeSpan RenewalMargin = TimeSpan.FromDays(2);

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(Interval);

        do
        {
            try
            {
                await RenewExpiringWatchesAsync(stoppingToken);
            }
            catch (Exception ex)
            {
                logger.LogError(ex, "Error renovando los watches de Gmail.");
            }
        }
        while (await timer.WaitForNextTickAsync(stoppingToken));
    }

    private async Task RenewExpiringWatchesAsync(CancellationToken cancellationToken)
    {
        using var scope = scopeFactory.CreateScope();
        var provider = scope.ServiceProvider;

        var connectionRepository = provider.GetRequiredService<IGmailConnectionRepository>();
        var currentUserService = provider.GetRequiredService<ICurrentUserService>();
        var googleOAuthService = provider.GetRequiredService<IGoogleOAuthService>();
        var gmailApiService = provider.GetRequiredService<IGmailApiService>();
        var tokenProtector = provider.GetRequiredService<ITokenProtector>();
        var unitOfWork = provider.GetRequiredService<IUnitOfWork>();

        var connections = await connectionRepository.GetExpiringWatchesAsync(DateTime.UtcNow.Add(RenewalMargin));

        foreach (var connection in connections)
        {
            // Cada conexión necesita su propio scope de usuario: el guardado pasa por los query filters.
            using var userScope = currentUserService.BeginUserScope(connection.UserId);

            try
            {
                var accessToken = await googleOAuthService.GetAccessTokenAsync(
                    tokenProtector.Unprotect(connection.EncryptedRefreshToken), cancellationToken);

                var watch = await gmailApiService.WatchAsync(accessToken, cancellationToken);
                connection.UpdateWatch(connection.LastHistoryId == 0 ? watch.HistoryId : connection.LastHistoryId, watch.Expiration);

                logger.LogInformation("Watch de Gmail renovado para el usuario {UserId} hasta {Expiration}.",
                    connection.UserId, watch.Expiration);
            }
            catch (GoogleRefreshTokenRevokedException)
            {
                logger.LogWarning("El usuario {UserId} debe reconectar Gmail: el refresh token ya no es válido.", connection.UserId);
                connection.MarkNeedsReconnect();
            }
            catch (Exception ex)
            {
                logger.LogError(ex, "Error renovando el watch de Gmail del usuario {UserId}.", connection.UserId);
            }

            await unitOfWork.SaveChangesAsync();
        }
    }
}
