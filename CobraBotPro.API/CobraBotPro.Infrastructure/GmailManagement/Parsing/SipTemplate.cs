namespace CobraBotPro.Infrastructure.GmailManagement.Parsing;

/// <summary>
/// La Tarjeta de Crédito Sip (de Financiera Oh) avisa cada consumo con "Establecimiento:", "Monto:" y "Fecha de
/// operación:", cada valor en la línea siguiente a su etiqueta, y la tarjeta enmascarada con X.
/// </summary>
internal class SipTemplate : BankEmailTemplateBase
{
    public override string Bank => "Sip";

    public override string[] SenderDomains =>
    [
        "servicioalcliente.sip.pe",
        "sip.pe",
    ];
}
