namespace CobraBotPro.Domain.AccountsReceivableAggregate.Enums;
public static class AccountReceivableErrorExtension
{
    public static string GetMessage(this AccountReceivableError error)
    {
        return error switch
        {
            AccountReceivableError.PaymentExceedDebtBalance => "Payment amount cannot exceed the current balance",
            AccountReceivableError.PaymentAlreadyMade => "This debt has already been paid",
            _ => string.Empty
        };
    }
}
