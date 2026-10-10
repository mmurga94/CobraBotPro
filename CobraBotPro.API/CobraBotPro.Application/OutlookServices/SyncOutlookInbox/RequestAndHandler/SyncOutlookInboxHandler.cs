using CobraBotPro.Application.OutlookServices.Common;
using CobraBotPro.Application.PendingExpenseServices.Common;
using CobraBotPro.Application.Services;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;
using Microsoft.Extensions.Logging;

namespace CobraBotPro.Application.OutlookServices.SyncOutlookInbox.RequestAndHandler;

public class SyncOutlookInboxHandler(
    IOutlookConnectionRepository connectionRepository,
    OutlookAccess outlookAccess,
    IOutlookMailService mailService,
    OutlookBankEmails bankEmails,
    BankEmailIngestor ingestor,
    IUnitOfWork unitOfWork,
    ILogger<SyncOutlookInboxHandler> logger)
    : IRequestHandler<SyncOutlookInboxRequest, int>
{
    // La recuperación no va más atrás que esto, aunque haga más que no se sincroniza.
    private static readonly TimeSpan MaxCatchUp = TimeSpan.FromDays(7);

    // Se vuelven a revisar unos minutos ya cubiertos: Graph fecha los correos con su reloj, no con el nuestro.
    private static readonly TimeSpan Overlap = TimeSpan.FromMinutes(5);

    public async Task<int> Handle(SyncOutlookInboxRequest request, CancellationToken cancellationToken)
    {
        var connection = await connectionRepository.GetForCurrentUserAsync();
        if (connection is null || !connection.IsActive || connection.NeedsReconnect) return 0;

        var accessToken = await outlookAccess.GetAccessTokenAsync(connection, cancellationToken);
        if (accessToken is null) return 0;

        try
        {
            await KeepSubscriptionAsync(connection, accessToken, request.RecreateSubscription, cancellationToken);
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            // Sin suscripción no llegan notificaciones, pero la recuperación de abajo igual trae los correos.
            logger.LogError(ex, "No se pudo renovar ni crear la suscripción de Outlook de {Email}.", connection.EmailAddress);
        }

        // Se guarda ya: si la recuperación falla, una suscripción que Graph acaba de crear no puede quedar sin
        // dueño en la base.
        await unitOfWork.SaveChangesAsync();

        var syncStartedAt = DateTime.UtcNow;
        var since = connection.LastSyncedAt - Overlap;
        if (since < syncStartedAt - MaxCatchUp) since = syncStartedAt - MaxCatchUp;

        var headers = await mailService.ListMessagesReceivedSinceAsync(accessToken, since, cancellationToken);
        var messages = await bankEmails.DownloadNewAsync(accessToken, headers, cancellationToken);
        var staged = await ingestor.StageAsync(messages, cancellationToken);

        connection.MarkSynced(syncStartedAt);
        await unitOfWork.SaveChangesAsync();
        await ingestor.NotifyAsync(staged, cancellationToken);

        if (staged.Created.Count > 0)
            logger.LogInformation("Recuperación de Outlook: {Reviewed} correo(s) revisados, {Created} gasto(s) pendiente(s).",
                headers.Count, staged.Created.Count);

        return staged.Created.Count;
    }

    /// <summary>Renovarla con el access token recién pedido también la vuelve a autorizar.</summary>
    private async Task KeepSubscriptionAsync(
        OutlookConnection connection, string accessToken, bool recreate, CancellationToken cancellationToken)
    {
        var subscription = connection.SubscriptionId is { } subscriptionId && !recreate
            ? await mailService.RenewSubscriptionAsync(accessToken, subscriptionId, cancellationToken)
            : null;

        // Nunca se pudo crear, o Graph la borró: se crea otra.
        subscription ??= await mailService.CreateSubscriptionAsync(accessToken, cancellationToken);

        connection.UpdateSubscription(subscription.Id, subscription.Expiration);
    }
}
