using CobraBotPro.Application.Common;
using CobraBotPro.Application.Enums;
using CobraBotPro.Application.Services;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;
using Microsoft.Extensions.Logging;

namespace CobraBotPro.Application.OutlookServices.CompleteOutlookConnection.RequestAndHandler;

public class CompleteOutlookConnectionHandler(
    IMicrosoftOAuthService oAuthService,
    IOAuthStateService oAuthStateService,
    IOutlookMailService mailService,
    IOutlookConnectionRepository connectionRepository,
    ITokenProtector tokenProtector,
    ICurrentUserService currentUserService,
    IUnitOfWork unitOfWork,
    ILogger<CompleteOutlookConnectionHandler> logger)
    : IRequestHandler<CompleteOutlookConnectionRequest, CommandResponse<Unit>>
{
    public async Task<CommandResponse<Unit>> Handle(CompleteOutlookConnectionRequest request, CancellationToken cancellationToken)
    {
        // El callback de Microsoft llega sin JWT: el state firmado es lo único que dice de quién es esta cuenta.
        var userId = oAuthStateService.Validate(request.State);
        if (userId is null)
            return CommandResponse.Failure<Unit>("El enlace de conexión expiró o no es válido. Vuelve a intentarlo.", ErrorType.BadRequest);

        using var scope = currentUserService.BeginUserScope(userId.Value);

        var tokens = await oAuthService.ExchangeCodeAsync(request.Code, cancellationToken);
        var emailAddress = await mailService.GetEmailAddressAsync(tokens.AccessToken, cancellationToken);
        var encrypted = tokenProtector.Protect(tokens.RefreshToken);

        var connection = await connectionRepository.GetForCurrentUserAsync();
        var previousSubscriptionId = connection?.SubscriptionId;

        if (connection is null)
        {
            connection = OutlookConnection.Create(emailAddress, encrypted);
            await connectionRepository.CreateAsync(connection);
        }
        else
        {
            connection.Reconnect(emailAddress, encrypted);
        }

        // La suscripción anterior (de cuando se perdió el acceso, o de otra cuenta) se reemplaza por una con el
        // permiso recién dado. Si no se puede borrar, caduca sola y sus avisos ya no encuentran dueño.
        if (previousSubscriptionId is not null)
        {
            connection.ClearSubscription();
            try
            {
                await mailService.DeleteSubscriptionAsync(tokens.AccessToken, previousSubscriptionId, cancellationToken);
            }
            catch (Exception ex)
            {
                logger.LogWarning(ex, "No se pudo borrar la suscripción anterior de Outlook {SubscriptionId}.", previousSubscriptionId);
            }
        }

        // Se guarda antes de suscribir: si Graph falla, la cuenta ya quedó conectada y la próxima sincronización
        // (al volver a la app, o la del servidor) crea la suscripción.
        await unitOfWork.SaveChangesAsync();

        try
        {
            var subscription = await mailService.CreateSubscriptionAsync(tokens.AccessToken, cancellationToken);
            connection.UpdateSubscription(subscription.Id, subscription.Expiration);
            await unitOfWork.SaveChangesAsync();

            logger.LogInformation("Outlook conectado para {Email}; la suscripción vence {Expiration}.", emailAddress, subscription.Expiration);
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Outlook quedó conectado para {Email} sin suscripción; se reintenta en la próxima sincronización.", emailAddress);
        }

        return CommandResponse.Success(Unit.Value);
    }
}
