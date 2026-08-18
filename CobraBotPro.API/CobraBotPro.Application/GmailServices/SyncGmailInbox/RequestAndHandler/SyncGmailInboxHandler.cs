using CobraBotPro.Application.GmailServices.IngestGmailMessages.RequestAndHandler;
using CobraBotPro.Application.Services;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;
using Microsoft.Extensions.Logging;

namespace CobraBotPro.Application.GmailServices.SyncGmailInbox.RequestAndHandler;

public class SyncGmailInboxHandler(
    IGmailConnectionRepository connectionRepository,
    IGoogleOAuthService googleOAuthService,
    IGmailApiService gmailApiService,
    ITokenProtector tokenProtector,
    IMediator mediator,
    IUnitOfWork unitOfWork,
    ILogger<SyncGmailInboxHandler> logger)
    : IRequestHandler<SyncGmailInboxRequest, int>
{
    // Gmail caduca el watch a los 7 días; se renueva con margen para no perder notificaciones.
    private static readonly TimeSpan RenewalMargin = TimeSpan.FromDays(2);

    public async Task<int> Handle(SyncGmailInboxRequest request, CancellationToken cancellationToken)
    {
        var connection = await connectionRepository.GetForCurrentUserAsync();
        if (connection is null || !connection.IsActive || connection.NeedsReconnect)
            return 0;

        if (connection.WatchExpiration is null || connection.WatchExpiration < DateTime.UtcNow.Add(RenewalMargin))
        {
            try
            {
                var accessToken = await googleOAuthService.GetAccessTokenAsync(
                    tokenProtector.Unprotect(connection.EncryptedRefreshToken), cancellationToken);

                var watch = await gmailApiService.WatchAsync(accessToken, cancellationToken);
                connection.UpdateWatch(connection.LastHistoryId == 0 ? watch.HistoryId : connection.LastHistoryId, watch.Expiration);
                await unitOfWork.SaveChangesAsync();
            }
            catch (GoogleRefreshTokenRevokedException)
            {
                // La ingesta de abajo lo detecta igual y marca la conexión para reconectar.
                logger.LogWarning("No se pudo renovar el watch: el refresh token ya no es válido.");
            }
        }

        return await mediator.Send(new IngestGmailMessagesRequest(), cancellationToken);
    }
}
