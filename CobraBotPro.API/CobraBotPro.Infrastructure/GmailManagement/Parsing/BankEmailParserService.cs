using CobraBotPro.Application.Services;
using CobraBotPro.Infrastructure.Common;
using Microsoft.Extensions.Logging;

namespace CobraBotPro.Infrastructure.GmailManagement.Parsing;

internal class BankEmailParserService(
    IEnumerable<IBankEmailTemplate> templates,
    LlmBankEmailParser llmParser,
    ILogger<BankEmailParserService> logger) : IBankEmailParserService
{
    public async Task<ParsedBankTransaction?> ParseAsync(
        string from,
        string subject,
        string body,
        string localCurrency,
        DateTime receivedAt,
        CancellationToken cancellationToken = default)
    {
        // Los bancos muestran la hora de Lima; el correo trae UTC. Sin convertir, un movimiento
        // de la noche se registraría con la fecha del día siguiente.
        var localReceivedAt = PeruTimeZone.FromUtc(receivedAt);

        var template = templates.FirstOrDefault(t => t.CanHandle(from, subject));

        if (template is not null)
        {
            var parsed = template.TryParse(subject, body, localCurrency, localReceivedAt);

            if (parsed is not null)
            {
                logger.LogInformation("Correo de {Bank} parseado con plantilla (isExpense={IsExpense}).", template.Bank, parsed.IsExpense);
                return parsed;
            }

            // La plantilla reconoció el remitente pero no el contenido: el banco probablemente
            // cambió el formato. El LLM cubre el hueco y este log avisa que hay que actualizarla.
            logger.LogWarning("La plantilla de {Bank} no pudo parsear el correo; se usará el LLM.", template.Bank);
        }

        var fromLlm = await llmParser.ParseAsync(from, subject, body, localCurrency, localReceivedAt, cancellationToken);
        logger.LogInformation("Correo de {From} parseado con LLM (isExpense={IsExpense}).", from, fromLlm?.IsExpense);

        return fromLlm;
    }
}
