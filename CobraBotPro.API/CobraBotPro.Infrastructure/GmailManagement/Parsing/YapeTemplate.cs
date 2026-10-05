using CobraBotPro.Application.Services;
using CobraBotPro.Domain.Enums;

namespace CobraBotPro.Infrastructure.GmailManagement.Parsing;

internal class YapeTemplate : BankEmailTemplateBase
{
    public override string Bank => "Yape";

    protected override string[] SenderDomains =>
    [
        "yape.pe",
        "yape.com.pe",
    ];

    protected override PaymentSource FindPaymentSource(string text, string search)
        => new("yape", "Yape", PaymentMethodType.Wallet);
}
