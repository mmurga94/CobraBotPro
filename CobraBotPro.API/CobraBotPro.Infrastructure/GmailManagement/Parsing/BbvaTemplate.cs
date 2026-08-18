namespace CobraBotPro.Infrastructure.GmailManagement.Parsing;

internal class BbvaTemplate : BankEmailTemplateBase
{
    public override string Bank => "BBVA";

    protected override string[] SenderDomains =>
    [
        "bbva.com.pe",
        "bbva.pe",
    ];
}
