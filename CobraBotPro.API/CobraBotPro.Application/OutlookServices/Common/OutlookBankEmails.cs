using CobraBotPro.Application.Services;
using CobraBotPro.Domain.RepositoryInterfaces;

namespace CobraBotPro.Application.OutlookServices.Common;

/// <summary>
/// De los correos del buzón, baja solo los de bancos que todavía no se ingirieron. Lo comparten la
/// notificación de un correo nuevo y la recuperación de los que no llegaron a notificarse.
/// </summary>
public class OutlookBankEmails(
    IOutlookMailService mailService,
    IBankEmailParserService parserService,
    IPendingExpenseRepository pendingExpenseRepository)
{
    public async Task<IReadOnlyList<EmailMessage>> DownloadNewAsync(
        string accessToken, IReadOnlyList<OutlookMessageHeader> headers, CancellationToken cancellationToken)
    {
        // Del resto del correo del usuario solo se mira el remitente: el contenido nunca se baja.
        var fromBanks = headers.Where(h => parserService.IsKnownSender(h.From)).ToList();
        if (fromBanks.Count == 0) return [];

        // Graph reintenta las notificaciones y la recuperación vuelve a listar unos minutos ya revisados: lo
        // que ya es un pendiente no se vuelve a bajar.
        var known = (await pendingExpenseRepository.GetExistingExternalIdsAsync(
            fromBanks.Select(h => h.InternetMessageId).OfType<string>())).ToHashSet();

        var downloaded = new List<EmailMessage>();
        foreach (var header in fromBanks.Where(h => h.InternetMessageId is null || !known.Contains(h.InternetMessageId)))
        {
            var message = await mailService.GetMessageAsync(accessToken, header.Id, cancellationToken);
            if (message is not null) downloaded.Add(message);
        }

        if (downloaded.Count == 0) return [];

        // El id final sale del MIME: si no trae Message-ID es una huella del contenido, que no se pudo mirar
        // antes de bajarlo. Y el mismo correo puede estar en dos carpetas.
        var ingested = (await pendingExpenseRepository.GetExistingExternalIdsAsync(downloaded.Select(m => m.Id))).ToHashSet();

        return downloaded
            .Where(m => !ingested.Contains(m.Id))
            .DistinctBy(m => m.Id)
            .ToList();
    }
}
