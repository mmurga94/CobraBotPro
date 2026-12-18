using CobraBotPro.Domain.Enums;

namespace CobraBotPro.Application.Services;

/// <summary>
/// Movimiento extraído de un correo del banco. <paramref name="IsExpense"/> en false marca los
/// correos que NO deben registrarse: extornos, anulaciones, abonos, OTP, estados de cuenta.
/// <paramref name="Time"/> es la hora de la operación (hora de Lima) solo si el correo la dice: ayuda a
/// recordar de qué fue el consumo.
/// </summary>
public record ParsedBankTransaction(
    bool IsExpense,
    string Description,
    decimal Amount,
    DateTime Date,
    string Currency,
    string? Bank,
    PaymentSource? PaymentSource = null,
    TimeOnly? Time = null);

/// <summary>
/// Con qué se pagó, según el correo. <paramref name="Key"/> es la huella que identifica a ese
/// medio de pago en los correos siguientes (el banco y los últimos 4 dígitos, o la billetera): con
/// ella la ingesta encuentra el medio de pago del usuario, o lo crea con <paramref name="Name"/>.
/// </summary>
public record PaymentSource(string Key, string Name, PaymentMethodType Type);

public interface IBankEmailParserService
{
    /// <summary>
    /// Dominios de los remitentes que reconoce alguna plantilla. Arman el filtro con que el usuario
    /// reenvía solo los correos de sus bancos.
    /// </summary>
    IReadOnlyList<string> SenderDomains { get; }

    /// <summary>Si alguna plantilla reconoce al remitente: los correos de otros se ignoran.</summary>
    bool IsKnownSender(string from);

    /// <param name="allowAi">
    /// Si el usuario aceptó que sus datos vayan a la IA. Sin eso, un correo del banco que la plantilla no
    /// entiende no se manda al LLM: se ignora.
    /// </param>
    Task<ParsedBankTransaction?> ParseAsync(
        string from,
        string subject,
        string body,
        string localCurrency,
        DateTime receivedAt,
        bool allowAi,
        CancellationToken cancellationToken = default);
}
