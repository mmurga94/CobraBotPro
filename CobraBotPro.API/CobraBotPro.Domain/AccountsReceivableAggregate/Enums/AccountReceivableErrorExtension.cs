namespace CobraBotPro.Domain.AccountsReceivableAggregate.Enums;
public static class AccountReceivableErrorExtension
{
    public static string GetMessage(this AccountReceivableError error)
    {
        return error switch
        {
            AccountReceivableError.PaymentExceedDebtBalance => "El monto del pago no puede exceder el saldo actual",
            AccountReceivableError.PaymentAlreadyMade => "Esta deuda ya ha sido pagada",
            AccountReceivableError.CannotUpdateWithPayments => "No se puede editar una cuenta por cobrar que tiene pagos aplicados",
            AccountReceivableError.InvalidDescription => "La descripción no puede estar vacía",
            AccountReceivableError.InvalidAmount => "El monto debe ser mayor a cero",
            AccountReceivableError.CannotDeleteWithPayments => "No se puede eliminar una deuda que tiene pagos aplicados",
            AccountReceivableError.CannotMoveWithPayments => "No se puede pasar a otro deudor una deuda que tiene pagos aplicados",
            AccountReceivableError.SameDebtor => "La deuda ya es de ese deudor",
            _ => string.Empty
        };
    }
}
