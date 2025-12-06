namespace CobraBotPro.Domain.AccountsReceivableAggregate.Enums;
public enum AccountReceivableError
{
    PaymentExceedDebtBalance,
    PaymentAlreadyMade,
    CannotUpdateWithPayments,
    InvalidDescription,
    InvalidAmount,
}
