using CobraBotPro.Application.Services;
using CobraBotPro.Infrastructure.Common;
using Microsoft.Extensions.Logging;

namespace CobraBotPro.Infrastructure.GmailManagement.Parsing;

internal class BankEmailParserService(
    IEnumerable<IBankEmailTemplate> templates,
    LlmBankEmailParser llmParser,
    ILogger<BankEmailParserService> logger) : IBankEmailParserService
{
    public IReadOnlyList<string> SenderDomains { get; } = templates.SelectMany(t => t.SenderDomains).Distinct().ToList();

    public bool IsKnownSender(string from) => templates.Any(t => t.CanHandle(from, string.Empty));

    public async Task<ParsedBankTransaction?> ParseAsync(
        string from,
        string subject,
        string body,
        string localCurrency,
        DateTime receivedAt,
        bool allowAi,
        CancellationToken cancellationToken = default)
    {
        // Los bancos muestran la hora de Lima; el correo trae UTC. Sin convertir, un movimiento
        // de la noche se registraría con la fecha del día siguiente.
        var localReceivedAt = PeruTimeZone.FromUtc(receivedAt);

        var template = templates.FirstOrDefault(t => t.CanHandle(from, subject));

        if (template is null)
        {
            // Remitente desconocido: cualquiera puede escribir a la dirección de reenvío, y una regla
            // mal armada reenvía de todo (newsletters, trabajo, spam). Mandarlo al LLM costaría
            // tokens por cada correo y expondría su contenido sin necesidad.
            // Para sumar un banco nuevo se agrega su plantilla, no se afloja este filtro.
            logger.LogDebug("Correo de {From} ignorado: ninguna plantilla reconoce el remitente.", from);
            return null;
        }

        var parsed = template.TryParse(subject, body, localCurrency, localReceivedAt);

        if (parsed is not null)
        {
            logger.LogInformation("Correo de {Bank} parseado con plantilla (isExpense={IsExpense}).", template.Bank, parsed.IsExpense);
            return parsed;
        }

        // La plantilla reconoció el remitente pero no el contenido: el banco probablemente cambió
        // el formato. El LLM cubre el hueco y este log avisa que hay que actualizar la plantilla.
        if (!allowAi)
        {
            logger.LogWarning("La plantilla de {Bank} no pudo parsear el correo y el usuario no aceptó la IA: se ignora.", template.Bank);
            return null;
        }

        logger.LogWarning("La plantilla de {Bank} no pudo parsear el correo; se usará el LLM.", template.Bank);

        var fromLlm = await llmParser.ParseAsync(from, subject, body, localCurrency, localReceivedAt, cancellationToken);
        logger.LogInformation("Correo de {From} parseado con LLM (isExpense={IsExpense}).", from, fromLlm?.IsExpense);

        return fromLlm;
    }
}
