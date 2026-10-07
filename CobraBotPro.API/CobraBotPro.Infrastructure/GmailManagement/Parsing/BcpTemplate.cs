namespace CobraBotPro.Infrastructure.GmailManagement.Parsing;

internal class BcpTemplate : BankEmailTemplateBase
{
    public override string Bank => "BCP";

    // Los yapeos recibidos también llegan desde este remitente; los descarta la base
    // por "Recibiste un yapeo".
    public override string[] SenderDomains =>
    [
        "notificacionesbcp.com.pe",
        "viabcp.com",
        "bcp.com.pe",
    ];
}
