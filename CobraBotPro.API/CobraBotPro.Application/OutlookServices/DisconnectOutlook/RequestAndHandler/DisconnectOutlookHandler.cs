using CobraBotPro.Application.Common;
using CobraBotPro.Application.Enums;
using CobraBotPro.Application.Services;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;
using Microsoft.Extensions.Logging;

namespace CobraBotPro.Application.OutlookServices.DisconnectOutlook.RequestAndHandler;

public class DisconnectOutlookHandler(
    IOutlookConnectionRepository connectionRepository,
    IMicrosoftOAuthService oAuthService,
    IOutlookMailService mailService,
    ITokenProtector tokenProtector,
    IUnitOfWork unitOfWork,
    ILogger<DisconnectOutlookHandler> logger)
    : IRequestHandler<DisconnectOutlookRequest, CommandResponse<Unit>>
{
    public async Task<CommandResponse<Unit>> Handle(DisconnectOutlookRequest request, CancellationToken cancellationToken)
    {
        var connection = await connectionRepository.GetForCurrentUserAsync();
        if (connection is null)
            return CommandResponse.Failure<Unit>("No hay una cuenta de Outlook conectada.", ErrorType.NotFound);

        if (connection.SubscriptionId is { } subscriptionId)
        {
            try
            {
                var tokens = await oAuthService.RefreshAsync(tokenProtector.Unprotect(connection.EncryptedRefreshToken), cancellationToken);
                await mailService.DeleteSubscriptionAsync(tokens.AccessToken, subscriptionId, cancellationToken);
            }
            catch (Exception ex)
            {
                // Si el token ya no sirve, la suscripción caduca sola y sus avisos ya no encuentran dueño.
                logger.LogWarning(ex, "No se pudo borrar la suscripción de Outlook al desconectar; se desconecta igual.");
            }
        }

        // Se borra el refresh token: desconectar deja a Cerdito sin forma de leer el correo.
        connection.Deactivate();
        await unitOfWork.SaveChangesAsync();

        return CommandResponse.Success(Unit.Value);
    }
}
