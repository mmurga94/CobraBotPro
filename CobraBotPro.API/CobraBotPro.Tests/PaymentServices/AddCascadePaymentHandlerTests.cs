using CobraBotPro.Application.Common;
using CobraBotPro.Application.Enums;
using CobraBotPro.Application.PaymentServices.AddCascadePayment.Models;
using CobraBotPro.Application.PaymentServices.AddCascadePayment.RequestAndHandler;
using CobraBotPro.Application.Tests.Fixtures;
using CobraBotPro.Domain.Entities;
using FluentAssertions;
using Moq;

namespace CobraBotPro.Application.Tests.PaymentServices;

public class AddCascadePaymentHandlerTests : IClassFixture<AddCascadePaymentFixture>
{
    private readonly AddCascadePaymentFixture _fixture;
    private readonly AddCascadePaymentHandler _handler;

    public AddCascadePaymentHandlerTests(AddCascadePaymentFixture fixture)
    {
        _fixture = fixture;
        _fixture.Reset();

        _handler = new AddCascadePaymentHandler(
            _fixture.PaymentRepository.Object,
            _fixture.AccountsReceivableRepository.Object,
            _fixture.UnitOfWork.Object);
    }

    [Fact]
    public async Task Handle_WithSingleUnpaidDebt_ShouldApplyFullPayment()
    {
        // Arrange
        int debtorId = 1;
        decimal paymentAmount = 100m;

        var debt = _fixture.CreateAccountsReceivable(
            id: 1,
            debtorId: debtorId,
            description: "Invoice 001",
            amount: 100m,
            dueDate: DateOnly.FromDateTime(DateTime.UtcNow.AddDays(-5)));

        _fixture.SetupGetAccountsReceivableByDebtorId(debtorId, new[] { debt });
        _fixture.SetupCreatePayment();
        _fixture.SetupSaveChanges();

        var request = new AddCascadePaymentRequest
        {
            DebtorId = debtorId,
            TotalAmount = paymentAmount
        };

        // Act
        var result = await _handler.Handle(request, CancellationToken.None);

        // Assert
        result.Should().NotBeNull();
        result.IsSuccess.Should().BeTrue();
        result.Data.Should().NotBeNull();
        result.Data!.TotalAmount.Should().Be(paymentAmount);
        result.Data.Applications.Should().HaveCount(1);
        result.Data.Applications[0].AccountsReceivableId.Should().Be(1);
        result.Data.Applications[0].AmountApplied.Should().Be(100m);
        result.Data.Applications[0].RemainingBalance.Should().Be(0);

        _fixture.PaymentRepository.Verify(x => x.CreatePaymentAsync(It.IsAny<Payment>()), Times.Once);
        _fixture.UnitOfWork.Verify(x => x.SaveChangesAsync(), Times.Once);

        // Verificar que la entidad SÍ fue modificada (pago completo)
        debt.AmountPaid.Should().Be(100m);
        debt.Paid.Should().BeTrue();
        debt.GetBalance().Should().Be(0m);
    }

    [Fact]
    public async Task Handle_WithPartialPayment_ShouldApplyPartialAmount()
    {
        // Arrange
        int debtorId = 1;
        decimal paymentAmount = 50m;

        var debt = _fixture.CreateAccountsReceivable(
            id: 1,
            debtorId: debtorId,
            description: "Invoice 001",
            amount: 100m,
            dueDate: DateOnly.FromDateTime(DateTime.UtcNow.AddDays(-5)));

        _fixture.SetupGetAccountsReceivableByDebtorId(debtorId, new[] { debt });
        _fixture.SetupCreatePayment();
        _fixture.SetupSaveChanges();

        var request = new AddCascadePaymentRequest
        {
            DebtorId = debtorId,
            TotalAmount = paymentAmount
        };

        // Act
        var result = await _handler.Handle(request, CancellationToken.None);

        // Assert
        result.Should().NotBeNull();
        result.IsSuccess.Should().BeTrue();
        result.Data.Should().NotBeNull();
        result.Data!.Applications.Should().HaveCount(1);
        result.Data.Applications[0].AmountApplied.Should().Be(50m);
        result.Data.Applications[0].RemainingBalance.Should().Be(50m);

        // Verificar que la entidad SÍ fue modificada (pago parcial)
        debt.AmountPaid.Should().Be(50m);
        debt.Paid.Should().BeFalse(); // No pagado completamente
        debt.GetBalance().Should().Be(50m);
    }

    [Fact]
    public async Task Handle_WithMultipleDebts_ShouldCascadeByDueDate()
    {
        // Arrange
        int debtorId = 1;
        decimal paymentAmount = 250m;

        var debt1 = _fixture.CreateAccountsReceivable(
            id: 1,
            debtorId: debtorId,
            description: "Invoice 001 - Oldest",
            amount: 100m,
            dueDate: DateOnly.FromDateTime(DateTime.UtcNow.AddDays(-10)));

        var debt2 = _fixture.CreateAccountsReceivable(
            id: 2,
            debtorId: debtorId,
            description: "Invoice 002 - Middle",
            amount: 100m,
            dueDate: DateOnly.FromDateTime(DateTime.UtcNow.AddDays(-5)));

        var debt3 = _fixture.CreateAccountsReceivable(
            id: 3,
            debtorId: debtorId,
            description: "Invoice 003 - Newest",
            amount: 100m,
            dueDate: DateOnly.FromDateTime(DateTime.UtcNow.AddDays(-1)));

        _fixture.SetupGetAccountsReceivableByDebtorId(debtorId, new[] { debt3, debt1, debt2 }); // Unordered
        _fixture.SetupCreatePayment();
        _fixture.SetupSaveChanges();

        var request = new AddCascadePaymentRequest
        {
            DebtorId = debtorId,
            TotalAmount = paymentAmount
        };

        // Act
        var result = await _handler.Handle(request, CancellationToken.None);

        // Assert
        result.Should().NotBeNull();
        result.IsSuccess.Should().BeTrue();
        result.Data.Should().NotBeNull();
        result.Data!.Applications.Should().HaveCount(3);

        // Verify cascade order by due date (oldest first)
        result.Data.Applications[0].AccountsReceivableId.Should().Be(1); // Oldest
        result.Data.Applications[0].AmountApplied.Should().Be(100m);
        result.Data.Applications[0].RemainingBalance.Should().Be(0);

        result.Data.Applications[1].AccountsReceivableId.Should().Be(2); // Middle
        result.Data.Applications[1].AmountApplied.Should().Be(100m);
        result.Data.Applications[1].RemainingBalance.Should().Be(0);

        result.Data.Applications[2].AccountsReceivableId.Should().Be(3); // Newest
        result.Data.Applications[2].AmountApplied.Should().Be(50m);
        result.Data.Applications[2].RemainingBalance.Should().Be(50m);

        // Verificar que las entidades fueron modificadas según el cascade
        debt1.AmountPaid.Should().Be(100m);
        debt1.Paid.Should().BeTrue();
        debt2.AmountPaid.Should().Be(100m);
        debt2.Paid.Should().BeTrue();
        debt3.AmountPaid.Should().Be(50m);
        debt3.Paid.Should().BeFalse(); // Solo pagado parcialmente
    }

    [Fact]
    public async Task Handle_WithExactAmountForMultipleDebts_ShouldPayFullyAllDebts()
    {
        // Arrange
        int debtorId = 1;
        decimal paymentAmount = 300m;

        var debt1 = _fixture.CreateAccountsReceivable(
            id: 1,
            debtorId: debtorId,
            description: "Invoice 001",
            amount: 100m,
            dueDate: DateOnly.FromDateTime(DateTime.UtcNow.AddDays(-10)));

        var debt2 = _fixture.CreateAccountsReceivable(
            id: 2,
            debtorId: debtorId,
            description: "Invoice 002",
            amount: 100m,
            dueDate: DateOnly.FromDateTime(DateTime.UtcNow.AddDays(-5)));

        var debt3 = _fixture.CreateAccountsReceivable(
            id: 3,
            debtorId: debtorId,
            description: "Invoice 003",
            amount: 100m,
            dueDate: DateOnly.FromDateTime(DateTime.UtcNow.AddDays(-1)));

        _fixture.SetupGetAccountsReceivableByDebtorId(debtorId, new[] { debt1, debt2, debt3 });
        _fixture.SetupCreatePayment();
        _fixture.SetupSaveChanges();

        var request = new AddCascadePaymentRequest
        {
            DebtorId = debtorId,
            TotalAmount = paymentAmount
        };

        // Act
        var result = await _handler.Handle(request, CancellationToken.None);

        // Assert
        result.Should().NotBeNull();
        result.IsSuccess.Should().BeTrue();
        result.Data.Should().NotBeNull();
        result.Data!.Applications.Should().HaveCount(3);
        result.Data.Applications.Should().AllSatisfy(app => app.RemainingBalance.Should().Be(0));
    }

    [Fact]
    public async Task Handle_WithNoUnpaidDebts_ShouldReturnFailure()
    {
        // Arrange
        int debtorId = 1;
        decimal paymentAmount = 100m;

        var paidDebt = _fixture.CreateAccountsReceivable(
            id: 1,
            debtorId: debtorId,
            description: "Invoice 001",
            amount: 100m,
            dueDate: DateOnly.FromDateTime(DateTime.UtcNow.AddDays(-5)),
            amountPaid: 100m,
            paid: true);

        _fixture.SetupGetAccountsReceivableByDebtorId(debtorId, new[] { paidDebt });

        var request = new AddCascadePaymentRequest
        {
            DebtorId = debtorId,
            TotalAmount = paymentAmount
        };

        // Act
        var result = await _handler.Handle(request, CancellationToken.None);

        // Assert
        result.Should().NotBeNull();
        result.IsSuccess.Should().BeFalse();
        result.ErrorMessage.Should().Be("No se encontraron deudas pendientes para este deudor");
        result.ErrorType.Should().Be(ErrorType.BadRequest);

        _fixture.PaymentRepository.Verify(x => x.CreatePaymentAsync(It.IsAny<Payment>()), Times.Never);
        _fixture.UnitOfWork.Verify(x => x.SaveChangesAsync(), Times.Never);
    }

    [Fact]
    public async Task Handle_WithEmptyAccountsList_ShouldReturnFailure()
    {
        // Arrange
        int debtorId = 1;
        decimal paymentAmount = 100m;

        _fixture.SetupGetAccountsReceivableByDebtorId(debtorId, Enumerable.Empty<AccountsReceivable>());

        var request = new AddCascadePaymentRequest
        {
            DebtorId = debtorId,
            TotalAmount = paymentAmount
        };

        // Act
        var result = await _handler.Handle(request, CancellationToken.None);

        // Assert
        result.Should().NotBeNull();
        result.IsSuccess.Should().BeFalse();
        result.ErrorMessage.Should().Be("No se encontraron deudas pendientes para este deudor");
        result.ErrorType.Should().Be(ErrorType.BadRequest);
    }

    [Fact]
    public async Task Handle_WithExcessPayment_ShouldReturnFailure()
    {
        // Arrange
        int debtorId = 1;
        decimal paymentAmount = 500m; // More than total debt

        var debt1 = _fixture.CreateAccountsReceivable(
            id: 1,
            debtorId: debtorId,
            description: "Invoice 001",
            amount: 100m,
            dueDate: DateOnly.FromDateTime(DateTime.UtcNow.AddDays(-10)));

        var debt2 = _fixture.CreateAccountsReceivable(
            id: 2,
            debtorId: debtorId,
            description: "Invoice 002",
            amount: 100m,
            dueDate: DateOnly.FromDateTime(DateTime.UtcNow.AddDays(-5)));

        _fixture.SetupGetAccountsReceivableByDebtorId(debtorId, new[] { debt1, debt2 });

        var request = new AddCascadePaymentRequest
        {
            DebtorId = debtorId,
            TotalAmount = paymentAmount
        };

        // Act
        var result = await _handler.Handle(request, CancellationToken.None);

        // Assert
        result.Should().NotBeNull();
        result.IsSuccess.Should().BeFalse();
        result.ErrorMessage.Should().Be("El monto total excede la suma de deudas pendientes");
        result.ErrorType.Should().Be(ErrorType.BadRequest);

        _fixture.PaymentRepository.Verify(x => x.CreatePaymentAsync(It.IsAny<Payment>()), Times.Never);
        _fixture.UnitOfWork.Verify(x => x.SaveChangesAsync(), Times.Never);

        // Verificar que las entidades NO fueron modificadas (validación ocurrió ANTES de modificar estado)
        debt1.AmountPaid.Should().Be(0);
        debt1.Paid.Should().BeFalse();
        debt2.AmountPaid.Should().Be(0);
        debt2.Paid.Should().BeFalse();
    }

    [Fact]
    public async Task Handle_WithPartiallyPaidDebts_ShouldApplyToRemainingBalance()
    {
        // Arrange
        int debtorId = 1;
        decimal paymentAmount = 150m;

        var debt1 = _fixture.CreateAccountsReceivable(
            id: 1,
            debtorId: debtorId,
            description: "Invoice 001",
            amount: 100m,
            dueDate: DateOnly.FromDateTime(DateTime.UtcNow.AddDays(-10)),
            amountPaid: 50m); // Already paid 50

        var debt2 = _fixture.CreateAccountsReceivable(
            id: 2,
            debtorId: debtorId,
            description: "Invoice 002",
            amount: 100m,
            dueDate: DateOnly.FromDateTime(DateTime.UtcNow.AddDays(-5)));

        _fixture.SetupGetAccountsReceivableByDebtorId(debtorId, new[] { debt1, debt2 });
        _fixture.SetupCreatePayment();
        _fixture.SetupSaveChanges();

        var request = new AddCascadePaymentRequest
        {
            DebtorId = debtorId,
            TotalAmount = paymentAmount
        };

        // Act
        var result = await _handler.Handle(request, CancellationToken.None);

        // Assert
        result.Should().NotBeNull();
        result.IsSuccess.Should().BeTrue();
        result.Data.Should().NotBeNull();
        result.Data!.Applications.Should().HaveCount(2);

        // First debt: had 50 remaining, payment should cover it fully
        result.Data.Applications[0].AccountsReceivableId.Should().Be(1);
        result.Data.Applications[0].AmountApplied.Should().Be(50m);
        result.Data.Applications[0].RemainingBalance.Should().Be(0);

        // Second debt: 100 remaining from 150-50=100
        result.Data.Applications[1].AccountsReceivableId.Should().Be(2);
        result.Data.Applications[1].AmountApplied.Should().Be(100m);
        result.Data.Applications[1].RemainingBalance.Should().Be(0);
    }

    [Fact]
    public async Task Handle_WithMixedPaidAndUnpaidDebts_ShouldOnlyApplyToUnpaid()
    {
        // Arrange
        int debtorId = 1;
        decimal paymentAmount = 100m;

        var paidDebt = _fixture.CreateAccountsReceivable(
            id: 1,
            debtorId: debtorId,
            description: "Invoice 001 - Paid",
            amount: 100m,
            dueDate: DateOnly.FromDateTime(DateTime.UtcNow.AddDays(-10)),
            amountPaid: 100m,
            paid: true);

        var unpaidDebt = _fixture.CreateAccountsReceivable(
            id: 2,
            debtorId: debtorId,
            description: "Invoice 002 - Unpaid",
            amount: 100m,
            dueDate: DateOnly.FromDateTime(DateTime.UtcNow.AddDays(-5)));

        _fixture.SetupGetAccountsReceivableByDebtorId(debtorId, new[] { paidDebt, unpaidDebt });
        _fixture.SetupCreatePayment();
        _fixture.SetupSaveChanges();

        var request = new AddCascadePaymentRequest
        {
            DebtorId = debtorId,
            TotalAmount = paymentAmount
        };

        // Act
        var result = await _handler.Handle(request, CancellationToken.None);

        // Assert
        result.Should().NotBeNull();
        result.IsSuccess.Should().BeTrue();
        result.Data.Should().NotBeNull();
        result.Data!.Applications.Should().HaveCount(1);
        result.Data.Applications[0].AccountsReceivableId.Should().Be(2); // Only unpaid debt
        result.Data.Applications[0].AmountApplied.Should().Be(100m);
    }

    [Fact]
    public async Task Handle_WithZeroAmount_ShouldReturnFailure()
    {
        // Arrange
        int debtorId = 1;
        decimal paymentAmount = 0m;

        var request = new AddCascadePaymentRequest
        {
            DebtorId = debtorId,
            TotalAmount = paymentAmount
        };

        // Act
        var result = await _handler.Handle(request, CancellationToken.None);

        // Assert
        result.Should().NotBeNull();
        result.IsSuccess.Should().BeFalse();
        result.ErrorMessage.Should().Be("El monto del pago debe ser mayor que cero");
        result.ErrorType.Should().Be(ErrorType.BadRequest);

        _fixture.PaymentRepository.Verify(x => x.CreatePaymentAsync(It.IsAny<Payment>()), Times.Never);
        _fixture.UnitOfWork.Verify(x => x.SaveChangesAsync(), Times.Never);
    }

    [Fact]
    public async Task Handle_WithNegativeAmount_ShouldReturnFailure()
    {
        // Arrange
        int debtorId = 1;
        decimal paymentAmount = -100m;

        var request = new AddCascadePaymentRequest
        {
            DebtorId = debtorId,
            TotalAmount = paymentAmount
        };

        // Act
        var result = await _handler.Handle(request, CancellationToken.None);

        // Assert
        result.Should().NotBeNull();
        result.IsSuccess.Should().BeFalse();
        result.ErrorMessage.Should().Be("El monto del pago debe ser mayor que cero");
        result.ErrorType.Should().Be(ErrorType.BadRequest);

        _fixture.PaymentRepository.Verify(x => x.CreatePaymentAsync(It.IsAny<Payment>()), Times.Never);
        _fixture.UnitOfWork.Verify(x => x.SaveChangesAsync(), Times.Never);
    }

    [Fact]
    public async Task Handle_WithNullDueDates_ShouldHandleCorrectly()
    {
        // Arrange
        int debtorId = 1;
        decimal paymentAmount = 150m;

        var debt1 = _fixture.CreateAccountsReceivable(
            id: 1,
            debtorId: debtorId,
            description: "Invoice 001 - No due date",
            amount: 100m,
            dueDate: null);

        var debt2 = _fixture.CreateAccountsReceivable(
            id: 2,
            debtorId: debtorId,
            description: "Invoice 002 - Has due date",
            amount: 100m,
            dueDate: DateOnly.FromDateTime(DateTime.UtcNow.AddDays(-5)));

        _fixture.SetupGetAccountsReceivableByDebtorId(debtorId, new[] { debt1, debt2 });
        _fixture.SetupCreatePayment();
        _fixture.SetupSaveChanges();

        var request = new AddCascadePaymentRequest
        {
            DebtorId = debtorId,
            TotalAmount = paymentAmount
        };

        // Act
        var result = await _handler.Handle(request, CancellationToken.None);

        // Assert
        result.Should().NotBeNull();
        result.IsSuccess.Should().BeTrue();
        result.Data.Should().NotBeNull();
        result.Data!.Applications.Should().HaveCount(2);
        result.Data.TotalAmount.Should().Be(paymentAmount);

        // Verify that debts with actual due dates are paid before null due dates
        result.Data.Applications[0].AccountsReceivableId.Should().Be(2); // Has due date - paid first
        result.Data.Applications[0].AmountApplied.Should().Be(100m);
        result.Data.Applications[0].RemainingBalance.Should().Be(0);

        result.Data.Applications[1].AccountsReceivableId.Should().Be(1); // Null due date - paid last
        result.Data.Applications[1].AmountApplied.Should().Be(50m);
        result.Data.Applications[1].RemainingBalance.Should().Be(50m);

        // Verify entity states
        debt2.AmountPaid.Should().Be(100m);
        debt2.Paid.Should().BeTrue();
        debt1.AmountPaid.Should().Be(50m);
        debt1.Paid.Should().BeFalse(); // Partially paid
    }

    [Fact]
    public async Task Handle_WithSameDueDates_ShouldApplyInConsistentOrder()
    {
        // Arrange
        int debtorId = 1;
        decimal paymentAmount = 150m;
        var sameDueDate = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(-5));

        var debt1 = _fixture.CreateAccountsReceivable(
            id: 1,
            debtorId: debtorId,
            description: "Invoice 001",
            amount: 100m,
            dueDate: sameDueDate);

        var debt2 = _fixture.CreateAccountsReceivable(
            id: 2,
            debtorId: debtorId,
            description: "Invoice 002",
            amount: 100m,
            dueDate: sameDueDate);

        _fixture.SetupGetAccountsReceivableByDebtorId(debtorId, new[] { debt1, debt2 });
        _fixture.SetupCreatePayment();
        _fixture.SetupSaveChanges();

        var request = new AddCascadePaymentRequest
        {
            DebtorId = debtorId,
            TotalAmount = paymentAmount
        };

        // Act
        var result = await _handler.Handle(request, CancellationToken.None);

        // Assert
        result.Should().NotBeNull();
        result.IsSuccess.Should().BeTrue();
        result.Data.Should().NotBeNull();
        result.Data!.Applications.Should().HaveCount(2);
        result.Data.TotalAmount.Should().Be(paymentAmount);

        // Verify total applied is correct, regardless of order
        var totalApplied = result.Data.Applications.Sum(a => a.AmountApplied);
        totalApplied.Should().Be(paymentAmount);
    }

    [Fact]
    public async Task Handle_WithVerySmallDecimals_ShouldHandleCorrectly()
    {
        // Arrange
        int debtorId = 1;
        decimal paymentAmount = 0.03m;

        var debt1 = _fixture.CreateAccountsReceivable(
            id: 1,
            debtorId: debtorId,
            description: "Invoice 001",
            amount: 0.02m,
            dueDate: DateOnly.FromDateTime(DateTime.UtcNow.AddDays(-5)));

        var debt2 = _fixture.CreateAccountsReceivable(
            id: 2,
            debtorId: debtorId,
            description: "Invoice 002",
            amount: 0.02m,
            dueDate: DateOnly.FromDateTime(DateTime.UtcNow.AddDays(-3)));

        _fixture.SetupGetAccountsReceivableByDebtorId(debtorId, [debt1, debt2]);
        _fixture.SetupCreatePayment();
        _fixture.SetupSaveChanges();

        var request = new AddCascadePaymentRequest
        {
            DebtorId = debtorId,
            TotalAmount = paymentAmount
        };

        // Act
        var result = await _handler.Handle(request, CancellationToken.None);

        // Assert
        result.Should().NotBeNull();
        result.IsSuccess.Should().BeTrue();
        result.Data.Should().NotBeNull();
        result.Data!.Applications.Should().HaveCount(2);
        result.Data.Applications[0].AmountApplied.Should().Be(0.02m);
        result.Data.Applications[0].RemainingBalance.Should().Be(0m);
        result.Data.Applications[1].AmountApplied.Should().Be(0.01m);
        result.Data.Applications[1].RemainingBalance.Should().Be(0.01m);
    }

    [Fact]
    public async Task Handle_ShouldCreatePaymentWithCascadeType()
    {
        // Arrange
        int debtorId = 1;
        decimal paymentAmount = 100m;
        Payment? capturedPayment = null;

        var debt = _fixture.CreateAccountsReceivable(
            id: 1,
            debtorId: debtorId,
            description: "Invoice 001",
            amount: 100m,
            dueDate: DateOnly.FromDateTime(DateTime.UtcNow.AddDays(-5)));

        _fixture.SetupGetAccountsReceivableByDebtorId(debtorId, [debt]);
        _fixture.PaymentRepository
            .Setup(x => x.CreatePaymentAsync(It.IsAny<Payment>()))
            .Callback<Payment>(p => capturedPayment = p)
            .ReturnsAsync((Payment p) => p);
        _fixture.SetupSaveChanges();

        var request = new AddCascadePaymentRequest
        {
            DebtorId = debtorId,
            TotalAmount = paymentAmount
        };

        // Act
        var result = await _handler.Handle(request, CancellationToken.None);

        // Assert
        result.Should().NotBeNull();
        result.IsSuccess.Should().BeTrue();
        capturedPayment.Should().NotBeNull();
        capturedPayment!.Type.Should().Be(Domain.Enums.PaymentType.Cascade);
        capturedPayment.DebtorId.Should().Be(debtorId);
        capturedPayment.TotalAmount.Should().Be(paymentAmount);
    }
}
