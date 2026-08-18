using CobraBotPro.Application.Common;
using CobraBotPro.Application.Enums;
using CobraBotPro.Application.Services;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;
using Microsoft.Extensions.Logging;

namespace CobraBotPro.Application.GmailServices.CompleteGmailConnection.RequestAndHandler;

public class CompleteGmailConnectionHandler(
    IGoogleOAuthService googleOAuthService,
    IOAuthStateService oAuthStateService,
    IGmailApiService gmailApiService,
    IGmailConnectionRepository connectionRepository,
    ITokenProtector tokenProtector,
    ICurrentUserService currentUserService,
    IUnitOfWork unitOfWork,
    ILogger<CompleteGmailConnectionHandler> logger)
    : IRequestHandler<CompleteGmailConnectionRequest, CommandResponse<Unit>>
{
    public async Task<CommandResponse<Unit>> Handle(CompleteGmailConnectionRequest request, CancellationToken cancellationToken)
    {
        // El callback de Google llega sin JWT: el state firmado es lo único que dice de quién es esta cuenta.
        var userId = oAuthStateService.Validate(request.State);
        if (userId is null)
            return CommandResponse.Failure<Unit>("El enlace de conexión expiró o no es válido. Vuelve a intentarlo.", ErrorType.BadRequest);

        using var scope = currentUserService.BeginUserScope(userId.Value);

        var tokens = await googleOAuthService.ExchangeCodeAsync(request.Code, cancellationToken);
        var profile = await gmailApiService.GetProfileAsync(tokens.AccessToken, cancellationToken);

        var existing = await connectionRepository.GetForCurrentUserAsync();
        var encrypted = tokenProtector.Protect(tokens.RefreshToken);

        if (existing is null)
        {
            var connection = GmailConnection.Create(profile.EmailAddress, encrypted);
            await connectionRepository.CreateAsync(connection);
            existing = connection;
        }
        else
        {
            existing.Reconnect(profile.EmailAddress, encrypted);
        }

        // El watch devuelve el historyId desde el que empezar a escuchar. Todo lo anterior se ignora
        // a propósito: no queremos importar meses de correos viejos al conectar.
        var watch = await gmailApiService.WatchAsync(tokens.AccessToken, cancellationToken);
        existing.UpdateWatch(watch.HistoryId, watch.Expiration);

        await unitOfWork.SaveChangesAsync();

        logger.LogInformation("Gmail conectado para {Email}; watch expira {Expiration}.", profile.EmailAddress, watch.Expiration);

        return CommandResponse.Success(Unit.Value);
    }
}
