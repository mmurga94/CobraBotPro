using CobraBotPro.Application.Common;
using CobraBotPro.Application.ExpenseServices.CreateExpense.Models;
using CobraBotPro.Application.ExpenseServices.CreateExpense.RequestAndHandler;
using CobraBotPro.Application.PendingExpenseServices.ConfirmPendingExpense.RequestAndHandler;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.Enums;
using CobraBotPro.Domain.RepositoryInterfaces;
using FluentAssertions;
using MediatR;
using Moq;

namespace CobraBotPro.Application.Tests.PendingExpenseServices;

public class ConfirmPendingExpenseHandlerTests
{
    [Fact]
    public async Task Handle_WhenTheAppStopsWaiting_StillConfirmsThePendingExpense()
    {
        var pending = PendingExpense.Create("correo-1", "WONG", 50m, new DateTime(2026, 12, 1), Currency.PEN);
        var repository = new Mock<IPendingExpenseRepository>();
        repository.Setup(r => r.GetByIdForUpdateAsync(1)).ReturnsAsync(pending);

        using var request = new CancellationTokenSource();
        var mediator = new Mock<IMediator>();
        mediator
            .Setup(m => m.Send(It.IsAny<CreateExpenseRequest>(), It.IsAny<CancellationToken>()))
            .Returns((CreateExpenseRequest _, CancellationToken token) =>
            {
                // El gasto ya se guardó y la app se cierra mientras se revisan los avisos de presupuestos.
                request.Cancel();
                token.ThrowIfCancellationRequested();
                return Task.FromResult(CommandResponse.Success(new CreateExpenseResponse { ExpenseId = 7 }));
            });

        var unitOfWork = new Mock<IUnitOfWork>();
        unitOfWork
            .Setup(u => u.ExecuteInTransactionAsync(It.IsAny<Func<Task<CommandResponse<Unit>>>>()))
            .Returns((Func<Task<CommandResponse<Unit>>> operation) => operation());

        var handler = new ConfirmPendingExpenseHandler(repository.Object, mediator.Object, unitOfWork.Object);
        var result = await handler.Handle(new ConfirmPendingExpenseRequest { PendingExpenseId = 1 }, request.Token);

        result.IsSuccess.Should().BeTrue();
        pending.Status.Should().Be(PendingExpenseStatus.Confirmed);
        pending.ExpenseId.Should().Be(7);
    }
}
