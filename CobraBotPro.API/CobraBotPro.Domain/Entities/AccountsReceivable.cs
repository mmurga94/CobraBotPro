using CobraBotPro.Domain.AccountsReceivableAggregate.Enums;
using CobraBotPro.Domain.Common;
using CobraBotPro.Domain.DebtorAggregate;

namespace CobraBotPro.Domain.Entities;

public class AccountsReceivable : IHasUserId
{
    public AccountsReceivable(int debtorId, string description, decimal amount, DateOnly? dueDate)
    {
        DebtorId = debtorId;
        Description = description;
        Amount = amount;
        CreatedAt = DateTime.UtcNow;
        DueDate = dueDate;
        AmountPaid = 0;
        Paid = false;
    }

    public int Id { get; private set; }

    public Guid UserId { get; set; }

    public int DebtorId { get; private set; }

    public Debtor Debtor { get; set; } = null!;

    public string Description { get; private set; } = string.Empty;

    public decimal Amount { get; private set; }

    public decimal AmountPaid { get; private set; }

    public bool Paid { get; private set; }

    public DateTime CreatedAt { get; private set; }

    public DateOnly? DueDate { get; private set; }

    public ICollection<PaymentApplication> PaymentApplications { get; set; } = [];

    public decimal GetBalance()
    {
        return Amount - AmountPaid;
    }

    public Result<decimal, AccountReceivableError> AddPayment(decimal payment)
    {
        if (Paid)
        {
            return Result.Failure<decimal, AccountReceivableError>(AccountReceivableError.PaymentAlreadyMade);
        }

        if (payment > GetBalance())
        {
            return Result.Failure<decimal, AccountReceivableError>(AccountReceivableError.PaymentExceedDebtBalance);
        }

        AmountPaid += payment;

        if(GetBalance() == 0)
        {
            Paid = true;
        }

        return Result.Success<decimal, AccountReceivableError>(AmountPaid);
    }

    public Result<bool, AccountReceivableError> Update(string description, decimal amount, DateOnly? dueDate)
    {
        if (AmountPaid > 0)
        {
            return Result.Failure<bool, AccountReceivableError>(AccountReceivableError.CannotUpdateWithPayments);
        }

        if (string.IsNullOrWhiteSpace(description))
        {
            return Result.Failure<bool, AccountReceivableError>(AccountReceivableError.InvalidDescription);
        }

        if (amount <= 0)
        {
            return Result.Failure<bool, AccountReceivableError>(AccountReceivableError.InvalidAmount);
        }

        Description = description;
        Amount = amount;
        DueDate = dueDate;

        return Result.Success<bool, AccountReceivableError>(true);
    }

    /// <summary>
    /// Pasa la deuda a otro deudor (p. ej. se anotó a la persona equivocada). Con pagos no se puede: los pagos
    /// son del deudor y quedarían repartidos entre dos personas.
    /// </summary>
    public Result<bool, AccountReceivableError> MoveToDebtor(Debtor debtor)
    {
        if (AmountPaid > 0)
        {
            return Result.Failure<bool, AccountReceivableError>(AccountReceivableError.CannotMoveWithPayments);
        }

        if (debtor.Id == DebtorId)
        {
            return Result.Failure<bool, AccountReceivableError>(AccountReceivableError.SameDebtor);
        }

        DebtorId = debtor.Id;
        Debtor = debtor;

        return Result.Success<bool, AccountReceivableError>(true);
    }

    /// <summary>Solo se elimina sin pagos: sus pagos quedarían sin la deuda a la que se aplicaron.</summary>
    public Result<bool, AccountReceivableError> CanDelete()
    {
        return AmountPaid > 0
            ? Result.Failure<bool, AccountReceivableError>(AccountReceivableError.CannotDeleteWithPayments)
            : Result.Success<bool, AccountReceivableError>(true);
    }
}
