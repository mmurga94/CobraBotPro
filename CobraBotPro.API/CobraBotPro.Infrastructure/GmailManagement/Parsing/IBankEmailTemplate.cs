using CobraBotPro.Application.Services;

namespace CobraBotPro.Infrastructure.GmailManagement.Parsing;

/// <summary>
/// Plantilla determinística para el correo de un banco. Se prueban en orden y la primera que
/// reconoce el remitente intenta parsear; si falla, el parser cae al LLM.
/// </summary>
internal interface IBankEmailTemplate
{
    string Bank { get; }

    /// <summary>
    /// Los remitentes del banco: van en el filtro de Gmail del usuario. La guía web para conectar Gmail
    /// (MisGastosDiarios.Landing/conectar-gmail.html) los trae escritos: al sumar uno, se suma allá (lo revisa
    /// GmailGuideTests).
    /// </summary>
    string[] SenderDomains { get; }

    bool CanHandle(string from, string subject);

    ParsedBankTransaction? TryParse(string subject, string body, string localCurrency, DateTime receivedAt);
}
