using CobraBotPro.Application.EmailForwardingServices.Common;
using CobraBotPro.Application.PendingExpenseServices.Common;
using CobraBotPro.Application.Services;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;
using Microsoft.Extensions.Logging;

namespace CobraBotPro.Application.EmailForwardingServices.IngestForwardedEmail.RequestAndHandler;

public class IngestForwardedEmailHandler(
    IEmailForwardingAddressRepository addressRepository,
    IPendingExpenseRepository pendingExpenseRepository,
    IBankEmailParserService parserService,
    BankEmailIngestor ingestor,
    IPushNotificationService pushNotificationService,
    IUnitOfWork unitOfWork,
    ILogger<IngestForwardedEmailHandler> logger)
    : IRequestHandler<IngestForwardedEmailRequest, int>
{
    public async Task<int> Handle(IngestForwardedEmailRequest request, CancellationToken cancellationToken)
    {
        var address = await addressRepository.GetForCurrentUserAsync()
            ?? throw new InvalidOperationException("Llegó un correo para un usuario sin dirección de reenvío.");

        var message = request.Message;

        if (GmailForwardingConfirmation.TryParse(message) is { } confirmation)
        {
            address.RecordConfirmation(confirmation.Code, confirmation.Url, confirmation.RequestedBy);
            await unitOfWork.SaveChangesAsync();

            logger.LogInformation("Llegó la confirmación de reenvío de Gmail (código {HasCode}).", confirmation.Code is not null);
            await NotifyConfirmationAsync(confirmation, cancellationToken);
            return 0;
        }

        address.RecordEmailReceived();

        // Reenviado a mano: el remitente es el usuario y el correo del banco viene citado en el cuerpo.
        // Si el remitente ya es un banco (lo reenvió un filtro), el correo llega tal cual.
        var email = parserService.IsKnownSender(message.From) ? message : ManualForward.Unwrap(message);

        // El remitente reintenta la entrega si no le respondimos a tiempo, y el Message-ID es el mismo.
        var alreadyIngested = (await pendingExpenseRepository.GetExistingExternalIdsAsync([email.Id])).Any();
        var staged = alreadyIngested
            ? new StagedPendingExpenses([], [])
            : await ingestor.StageAsync([email], cancellationToken);

        await unitOfWork.SaveChangesAsync();
        await ingestor.NotifyAsync(staged, cancellationToken);

        return staged.Created.Count;
    }

    private async Task NotifyConfirmationAsync(GmailForwardingConfirmation confirmation, CancellationToken cancellationToken)
    {
        // El código va en el título: el usuario lo copia en Gmail desde la computadora sin abrir la app.
        var from = confirmation.RequestedBy is { } account ? $" desde {account}" : string.Empty;
        var (title, body) = confirmation.Code is { } code
            ? ($"Código de Gmail: {code}", $"Ingrésalo en Gmail para confirmar el reenvío{from}.")
            : ("Confirma el reenvío en Gmail", $"Toca para confirmar el reenvío{from}.");

        await pushNotificationService.SendToCurrentUserAsync(
            title,
            body,
            new { action = "email-forwarding" },
            cancellationToken: cancellationToken);
    }
}
