namespace CobraBotPro.Application.Services;

/// <summary>
/// Movimiento extraído de un correo del banco. <paramref name="IsExpense"/> en false marca los
/// correos que NO deben registrarse: extornos, anulaciones, abonos, OTP, estados de cuenta.
/// </summary>
public record ParsedBankTransaction(
    bool IsExpense,
    string Description,
    decimal Amount,
    DateTime Date,
    string Currency,
    string? Bank);

public interface IBankEmailParserService
{
    Task<ParsedBankTransaction?> ParseAsync(
        string from,
        string subject,
        string body,
        string localCurrency,
        DateTime receivedAt,
        CancellationToken cancellationToken = default);
}
