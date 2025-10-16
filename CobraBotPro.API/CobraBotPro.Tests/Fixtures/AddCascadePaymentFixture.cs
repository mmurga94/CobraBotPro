using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using CobraBotPro.Domain.RepositoryInterfaces.Params;
using Moq;

namespace CobraBotPro.Application.Tests.Fixtures;

public class AddCascadePaymentFixture
{
    public Mock<IPaymentRepository> PaymentRepository { get; }
    public Mock<IAccountsReceivableRepository> AccountsReceivableRepository { get; }
    public Mock<IUnitOfWork> UnitOfWork { get; }

    public AddCascadePaymentFixture()
    {
        PaymentRepository = new Mock<IPaymentRepository>();
        AccountsReceivableRepository = new Mock<IAccountsReceivableRepository>();
        UnitOfWork = new Mock<IUnitOfWork>();
    }

    public void Reset()
    {
        PaymentRepository.Reset();
        AccountsReceivableRepository.Reset();
        UnitOfWork.Reset();
    }

    public AccountsReceivable CreateAccountsReceivable(
        int id,
        int debtorId,
        string description,
        decimal amount,
        DateOnly? dueDate,
        decimal amountPaid = 0,
        bool paid = false)
    {
        var accountsReceivable = new AccountsReceivable(debtorId, description, amount, dueDate);

        // Use reflection to set private properties for testing
        SetPrivateProperty(accountsReceivable, "Id", id);

        if (amountPaid > 0)
        {
            accountsReceivable.AddPayment(amountPaid);
        }

        return accountsReceivable;
    }

    public void SetupGetAccountsReceivableByDebtorId(int debtorId, IEnumerable<AccountsReceivable> accounts)
    {
        AccountsReceivableRepository
            .Setup(x => x.GetAccountsReceivableByDebtorIdAsync(It.IsAny<GetByDebtorIdParams>()))
            .ReturnsAsync(accounts);
    }

    public void SetupCreatePayment()
    {
        PaymentRepository
            .Setup(x => x.CreatePaymentAsync(It.IsAny<Payment>()))
            .ReturnsAsync((Payment p) => p);
    }

    public void SetupSaveChanges()
    {
        UnitOfWork
            .Setup(x => x.SaveChangesAsync())
            .Returns(Task.CompletedTask);
    }

    private static void SetPrivateProperty(object obj, string propertyName, object value)
    {
        var property = obj.GetType().GetProperty(propertyName);
        if (property != null)
        {
            property.SetValue(obj, value);
        }
    }
}
