using CobraBotPro.Application.OutlookServices.Common;
using CobraBotPro.Application.PendingExpenseServices.Common;
using CobraBotPro.Application.Services;
using CobraBotPro.Domain.RepositoryInterfaces;
using MediatR;
using Microsoft.Extensions.Logging;

namespace CobraBotPro.Application.OutlookServices.IngestOutlookMessage.RequestAndHandler;

public class IngestOutlookMessageHandler(
    IOutlookConnectionRepository connectionRepository,
    OutlookAccess outlookAccess,
    IOutlookMailService mailService,
    OutlookBankEmails bankEmails,
    BankEmailIngestor ingestor,
    IUnitOfWork unitOfWork,
    ILogger<IngestOutlookMessageHandler> logger)
    : IRequestHandler<IngestOutlookMessageRequest, int>
{
    public async Task<int> Handle(IngestOutlookMessageRequest request, CancellationToken cancellationToken)
    {
        var connection = await connectionRepository.GetForCurrentUserAsync();
        // Si ya se pidió reconectar, no se reintenta: cada correo nuevo volvería a mandar la push.
        if (connection is null || !connection.IsActive || connection.NeedsReconnect) return 0;

        var accessToken = await outlookAccess.GetAccessTokenAsync(connection, cancellationToken);
        if (accessToken is null) return 0;

        var header = await mailService.GetMessageHeaderAsync(accessToken, request.MessageId, cancellationToken);
        IReadOnlyList<EmailMessage> messages = header is null ? [] : await bankEmails.DownloadNewAsync(accessToken, [header], cancellationToken);

        var staged = await ingestor.StageAsync(messages, cancellationToken);

        // También guarda el refresh token que acaba de entregar Microsoft, aunque el correo no fuera del banco.
        await unitOfWork.SaveChangesAsync();
        await ingestor.NotifyAsync(staged, cancellationToken);

        if (staged.Created.Count > 0)
            logger.LogInformation("Correo de Outlook procesado: {Created} gasto(s) pendiente(s).", staged.Created.Count);

        return staged.Created.Count;
    }
}
