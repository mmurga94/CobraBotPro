using CobraBotPro.Application.PendingExpenseServices.Common;
using CobraBotPro.Application.Services;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;
using Microsoft.Extensions.Logging;

namespace CobraBotPro.Application.GmailServices.IngestGmailMessages.RequestAndHandler;

public class IngestGmailMessagesHandler(
    IGmailConnectionRepository connectionRepository,
    IGoogleOAuthService googleOAuthService,
    IGmailApiService gmailApiService,
    IPendingExpenseRepository pendingExpenseRepository,
    BankEmailIngestor ingestor,
    ITokenProtector tokenProtector,
    IPushNotificationService pushNotificationService,
    IUnitOfWork unitOfWork,
    ILogger<IngestGmailMessagesHandler> logger)
    : IRequestHandler<IngestGmailMessagesRequest, int>
{
    public async Task<int> Handle(IngestGmailMessagesRequest request, CancellationToken cancellationToken)
    {
        var connection = await connectionRepository.GetForCurrentUserAsync();
        // Si ya se pidió reconectar, no se reintenta: cada correo nuevo volvería a mandar la push.
        if (connection is null || !connection.IsActive || connection.NeedsReconnect)
        {
            logger.LogInformation("No hay conexión de Gmail activa; nada que ingerir.");
            return 0;
        }

        string accessToken;
        try
        {
            accessToken = await googleOAuthService.GetAccessTokenAsync(
                tokenProtector.Unprotect(connection.EncryptedRefreshToken), cancellationToken);
        }
        catch (Exception ex) when (ex is GoogleRefreshTokenRevokedException or TokenUnreadableException)
        {
            // Revocado en Google o ilegible aquí (se perdieron las claves de cifrado): en ambos casos
            // el token no sirve más y solo lo arregla volver a conectar.
            logger.LogWarning(ex, "El refresh token de Gmail dejó de ser válido; hay que reconectar.");
            connection.MarkNeedsReconnect();
            await unitOfWork.SaveChangesAsync();

            await pushNotificationService.SendToCurrentUserAsync(
                "Reconecta tu Gmail",
                "Perdimos el acceso a tu correo. Vuelve a conectarlo para seguir registrando tus consumos.",
                new { action = "reconnect-gmail" },
                cancellationToken: cancellationToken);

            return 0;
        }

        var (messageIds, latestHistoryId) = await ResolveNewMessageIdsAsync(accessToken, connection.LastHistoryId, cancellationToken);
        if (messageIds.Count == 0)
        {
            if (latestHistoryId.HasValue) connection.UpdateHistoryId(latestHistoryId.Value);
            await unitOfWork.SaveChangesAsync();
            return 0;
        }

        var alreadyKnown = (await pendingExpenseRepository.GetExistingExternalIdsAsync(messageIds)).ToHashSet();
        var toProcess = messageIds.Where(id => !alreadyKnown.Contains(id)).ToList();

        var messages = new List<EmailMessage>();
        foreach (var messageId in toProcess)
        {
            var message = await gmailApiService.GetMessageAsync(accessToken, messageId, cancellationToken);
            if (message is not null) messages.Add(message);
        }

        var staged = await ingestor.StageAsync(messages, cancellationToken);

        if (latestHistoryId.HasValue) connection.UpdateHistoryId(latestHistoryId.Value);
        await unitOfWork.SaveChangesAsync();

        await ingestor.NotifyAsync(staged, cancellationToken);

        logger.LogInformation("Ingesta de Gmail: {Total} mensaje(s) revisados, {Created} gasto(s) pendiente(s) creados.",
            toProcess.Count, staged.Created.Count);

        return staged.Created.Count;
    }

    private async Task<(IReadOnlyList<string> MessageIds, long? LatestHistoryId)> ResolveNewMessageIdsAsync(
        string accessToken, long lastHistoryId, CancellationToken cancellationToken)
    {
        if (lastHistoryId > 0)
        {
            var history = await gmailApiService.ListHistoryAsync(accessToken, lastHistoryId, cancellationToken);
            if (!history.HistoryExpired)
                return (history.MessageIds, history.LatestHistoryId);
        }

        // Sin punto de partida usable: se cae al listado por remitente de los últimos días.
        var ids = await gmailApiService.ListBankSenderMessageIdsAsync(accessToken, cancellationToken);
        var profile = await gmailApiService.GetProfileAsync(accessToken, cancellationToken);

        return (ids, profile.HistoryId);
    }
}
