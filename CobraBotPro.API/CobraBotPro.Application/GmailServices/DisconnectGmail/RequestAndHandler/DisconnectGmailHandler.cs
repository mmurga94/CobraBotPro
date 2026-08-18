using CobraBotPro.Application.Common;
using CobraBotPro.Application.Enums;
using CobraBotPro.Application.Services;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;
using Microsoft.Extensions.Logging;

namespace CobraBotPro.Application.GmailServices.DisconnectGmail.RequestAndHandler;

public class DisconnectGmailHandler(
    IGmailConnectionRepository connectionRepository,
    IGoogleOAuthService googleOAuthService,
    IGmailApiService gmailApiService,
    ITokenProtector tokenProtector,
    IUnitOfWork unitOfWork,
    ILogger<DisconnectGmailHandler> logger)
    : IRequestHandler<DisconnectGmailRequest, CommandResponse<Unit>>
{
    public async Task<CommandResponse<Unit>> Handle(DisconnectGmailRequest request, CancellationToken cancellationToken)
    {
        var connection = await connectionRepository.GetForCurrentUserAsync();
        if (connection is null)
            return CommandResponse.Failure<Unit>("No hay una cuenta de Gmail conectada.", ErrorType.NotFound);

        try
        {
            var accessToken = await googleOAuthService.GetAccessTokenAsync(tokenProtector.Unprotect(connection.EncryptedRefreshToken), cancellationToken);
            await gmailApiService.StopAsync(accessToken, cancellationToken);
        }
        catch (Exception ex)
        {
            // Si el token ya no sirve, el watch caduca solo en 7 días. Desconectar igual.
            logger.LogWarning(ex, "No se pudo detener el watch de Gmail al desconectar; se desactiva la conexión de todos modos.");
        }

        connection.Deactivate();
        await unitOfWork.SaveChangesAsync();

        return CommandResponse.Success(Unit.Value);
    }
}
