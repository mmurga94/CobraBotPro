using CobraBotPro.Application.AccountsReceivableServices.DeleteAccountsReceivable.RequestAndHandler;
using CobraBotPro.Application.AccountsReceivableServices.MoveAccountsReceivable.RequestAndHandler;
using CobraBotPro.Application.Enums;
using CobraBotPro.Domain.DebtorAggregate;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using FluentAssertions;
using Moq;

namespace CobraBotPro.Application.Tests.AccountsReceivableServices;

public class DeleteAndMoveAccountsReceivableHandlerTests
{
    private readonly Mock<IAccountsReceivableRepository> _accounts = new();
    private readonly Mock<IDebtorRepository> _debtors = new();
    private readonly Mock<IUnitOfWork> _unitOfWork = new();

    private static Debtor DebtorWithId(int id, string name)
    {
        var debtor = Debtor.Create(name, null).Entity;
        typeof(Debtor).GetProperty(nameof(Debtor.Id))!.SetValue(debtor, id);
        return debtor;
    }

    private AccountsReceivable GivenDebt(int debtorId = 1, decimal paid = 0)
    {
        var debt = new AccountsReceivable(debtorId, "Almuerzo", 50m, null);
        if (paid > 0) debt.AddPayment(paid);
        _accounts.Setup(x => x.GetAccountsReceivableByIdAsync(10)).ReturnsAsync(debt);
        return debt;
    }

    private DeleteAccountsReceivableHandler DeleteHandler() => new(_accounts.Object, _unitOfWork.Object);

    private MoveAccountsReceivableHandler MoveHandler() => new(_accounts.Object, _debtors.Object, _unitOfWork.Object);

    [Fact]
    public async Task Elimina_una_deuda_sin_pagos()
    {
        var debt = GivenDebt();

        var result = await DeleteHandler().Handle(new DeleteAccountsReceivableRequest { Id = 10 }, default);

        result.IsSuccess.Should().BeTrue();
        _accounts.Verify(x => x.DeleteAccountsReceivable(debt), Times.Once);
        _unitOfWork.Verify(x => x.SaveChangesAsync(), Times.Once);
    }

    [Fact]
    public async Task No_elimina_una_deuda_con_pagos()
    {
        GivenDebt(paid: 10m);

        var result = await DeleteHandler().Handle(new DeleteAccountsReceivableRequest { Id = 10 }, default);

        result.IsFailure.Should().BeTrue();
        result.ErrorType.Should().Be(ErrorType.BadRequest);
        _accounts.Verify(x => x.DeleteAccountsReceivable(It.IsAny<AccountsReceivable>()), Times.Never);
        _unitOfWork.Verify(x => x.SaveChangesAsync(), Times.Never);
    }

    [Fact]
    public async Task Eliminar_una_deuda_que_no_existe_es_not_found()
    {
        var result = await DeleteHandler().Handle(new DeleteAccountsReceivableRequest { Id = 99 }, default);

        result.ErrorType.Should().Be(ErrorType.NotFound);
    }

    [Fact]
    public async Task Pasa_una_deuda_sin_pagos_a_otro_deudor()
    {
        var debt = GivenDebt(debtorId: 1);
        var pedro = DebtorWithId(2, "Pedro");
        _debtors.Setup(x => x.GetDebtorByIdAync(2)).ReturnsAsync(pedro);

        var result = await MoveHandler().Handle(new MoveAccountsReceivableRequest { Id = 10, DebtorId = 2 }, default);

        result.IsSuccess.Should().BeTrue();
        debt.DebtorId.Should().Be(2);
        debt.Debtor.Should().BeSameAs(pedro);
        _unitOfWork.Verify(x => x.SaveChangesAsync(), Times.Once);
    }

    [Fact]
    public async Task No_pasa_una_deuda_con_pagos()
    {
        var debt = GivenDebt(debtorId: 1, paid: 10m);
        _debtors.Setup(x => x.GetDebtorByIdAync(2)).ReturnsAsync(DebtorWithId(2, "Pedro"));

        var result = await MoveHandler().Handle(new MoveAccountsReceivableRequest { Id = 10, DebtorId = 2 }, default);

        result.ErrorType.Should().Be(ErrorType.BadRequest);
        debt.DebtorId.Should().Be(1);
        _unitOfWork.Verify(x => x.SaveChangesAsync(), Times.Never);
    }

    [Fact]
    public async Task No_pasa_la_deuda_al_mismo_deudor()
    {
        GivenDebt(debtorId: 1);
        _debtors.Setup(x => x.GetDebtorByIdAync(1)).ReturnsAsync(DebtorWithId(1, "María"));

        var result = await MoveHandler().Handle(new MoveAccountsReceivableRequest { Id = 10, DebtorId = 1 }, default);

        result.ErrorType.Should().Be(ErrorType.BadRequest);
        _unitOfWork.Verify(x => x.SaveChangesAsync(), Times.Never);
    }

    [Fact]
    public async Task Un_deudor_que_no_es_suyo_es_not_found()
    {
        var debt = GivenDebt(debtorId: 1);

        var result = await MoveHandler().Handle(new MoveAccountsReceivableRequest { Id = 10, DebtorId = 7 }, default);

        result.ErrorType.Should().Be(ErrorType.NotFound);
        debt.DebtorId.Should().Be(1);
    }
}
