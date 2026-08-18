namespace CobraBotPro.Infrastructure.GmailManagement.Parsing;

internal class YapeTemplate : BankEmailTemplateBase
{
    public override string Bank => "Yape";

    protected override string[] SenderDomains =>
    [
        "yape.pe",
        "yape.com.pe",
    ];
}
