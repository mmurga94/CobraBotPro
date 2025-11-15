namespace CobraBotPro.Domain.AccountsReceivableAggregate.Enums;
public static class AccountReceivableErrorExtension
{
    public static string GetMessage(this AccountReceivableError error)
    {
        return error switch
        {
            AccountReceivableError.PaymentExceedDebtBalance => "El monto del pago no puede exceder el saldo actual",
            AccountReceivableError.PaymentAlreadyMade => "Esta deuda ya ha sido pagada",
            _ => string.Empty
        };
    }
}
