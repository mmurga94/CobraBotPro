using CobraBotPro.Application.Services;

namespace CobraBotPro.Infrastructure.GmailManagement.Parsing;

/// <summary>
/// Plantilla determinística para el correo de un banco. Se prueban en orden y la primera que
/// reconoce el remitente intenta parsear; si falla, el parser cae al LLM.
/// </summary>
internal interface IBankEmailTemplate
{
    string Bank { get; }

    string[] SenderDomains { get; }

    bool CanHandle(string from, string subject);

    ParsedBankTransaction? TryParse(string subject, string body, string localCurrency, DateTime receivedAt);
}
