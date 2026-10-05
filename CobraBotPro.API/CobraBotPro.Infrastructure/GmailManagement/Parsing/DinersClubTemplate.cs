using CobraBotPro.Application.Services;
using CobraBotPro.Domain.Enums;

namespace CobraBotPro.Infrastructure.GmailManagement.Parsing;

/// <summary>
/// Diners no manda pares etiqueta/valor sino una sola frase ("...horas en el comercio CHIFA FU WA
/// PE por un importe de S/ 21.00"). La base igual la lee: "comercio" e "importe" hacen de
/// etiquetas, y el nombre del comercio termina en un salto de línea (en la siguiente va el país).
/// </summary>
internal class DinersClubTemplate : BankEmailTemplateBase
{
    public override string Bank => "Diners Club";

    protected override string[] SenderDomains =>
    [
        "dinersenlinea.pe",
    ];

    // El correo no trae los últimos 4 dígitos: todos los consumos van a una sola "Diners Club".
    protected override PaymentSource FindPaymentSource(string text, string search)
        => new("diners club", "Diners Club", PaymentMethodType.CreditCard);
}
