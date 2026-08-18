namespace CobraBotPro.Infrastructure.GmailManagement.Parsing;

internal class InterbankTemplate : BankEmailTemplateBase
{
    public override string Bank => "Interbank";

    protected override string[] SenderDomains =>
    [
        "netinterbank.com.pe",
        "interbank.com.pe",
        "interbank.pe",
    ];
}
