using System.Text.RegularExpressions;
using CobraBotPro.Application.Services;
using CobraBotPro.Domain.Enums;

namespace CobraBotPro.Infrastructure.GmailManagement.Parsing;

/// <summary>
/// Banco Falabella avisa los consumos con la tarjeta CMR ("Notificación de Operaciones CMR") con pares
/// etiqueta/valor ("Comercio:", "Monto:", "Fecha: 10-octubre-2026") que la base lee tal cual.
/// </summary>
internal partial class FalabellaTemplate : BankEmailTemplateBase
{
    public override string Bank => "Banco Falabella";

    public override string[] SenderDomains =>
    [
        "pe.notificaciones.bancofalabella.com",
        "bancofalabella.com",
    ];

    public override ParsedBankTransaction? TryParse(string subject, string body, string localCurrency, DateTime receivedAt)
    {
        var result = base.TryParse(subject, body, localCurrency, receivedAt);

        // El comercio viene como lo manda la red de la tarjeta: "Smart Fit Peru 551138789999 Pe" (el nombre,
        // un código y el país). Lo que reconoce el usuario es el nombre.
        return result is { IsExpense: true }
            ? result with { Description = MerchantCodeAndCountryRegex().Replace(result.Description, string.Empty) }
            : result;
    }

    /// <summary>
    /// "Tarjeta CMR" es la tarjeta de crédito del banco, y el correo no dice "crédito": se la nombra como la
    /// conoce el usuario.
    /// </summary>
    protected override PaymentSource? FindPaymentSource(string text, string search)
    {
        if (!search.Contains("cmr", StringComparison.Ordinal)) return base.FindPaymentSource(text, search);

        return FindCardLast4(text, search) is { } last4
            ? new PaymentSource($"banco falabella|{last4}", $"CMR ••{last4}", PaymentMethodType.CreditCard)
            : new PaymentSource("banco falabella|cmr", "CMR", PaymentMethodType.CreditCard);
    }

    [GeneratedRegex(@"\s+\d{6,}\s+[A-Za-z]{2}$")]
    private static partial Regex MerchantCodeAndCountryRegex();
}
