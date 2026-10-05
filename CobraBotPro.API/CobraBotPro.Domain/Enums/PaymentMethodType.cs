namespace CobraBotPro.Domain.Enums;

public enum PaymentMethodType
{
    Cash,
    CreditCard,
    DebitCard,
    /// <summary>Tarjeta de la que el correo del banco no dice si es de crédito o de débito.</summary>
    Card,
    Account,
    /// <summary>Yape, Plin.</summary>
    Wallet,
}
