using CobraBotPro.Application.Common;
using CobraBotPro.Application.PendingExpenseServices.ConfirmPendingExpense.RequestAndHandler;
using CobraBotPro.Application.PendingExpenseServices.DiscardPendingExpense.RequestAndHandler;
using CobraBotPro.Application.PendingExpenseServices.ResolvePendingExpenseByToken.RequestAndHandler;
using CobraBotPro.Application.Services;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.Enums;
using CobraBotPro.Domain.RepositoryInterfaces;
using CobraBotPro.Infrastructure.PendingAlarmManagement;
using CobraBotPro.Infrastructure.PendingExpenseManagement;
using FluentAssertions;
using MediatR;
using Microsoft.Extensions.Configuration;
using Moq;

namespace CobraBotPro.Application.Tests.PendingExpenseServices;

public class ResolvePendingExpenseByTokenTests
{
    private static readonly Guid UserId = Guid.NewGuid();

    private readonly IConfiguration configuration = new ConfigurationBuilder()
        .AddInMemoryCollection(new Dictionary<string, string?> { ["Auth:JwtSecret"] = "secreto-de-prueba" })
        .Build();
    private readonly Mock<IMediator> mediator = new();
    private readonly Mock<ICurrentUserService> currentUser = new();

    private PendingExpenseTokenService Tokens => new(configuration);

    public ResolvePendingExpenseByTokenTests()
    {
        mediator.Setup(m => m.Send(It.IsAny<ConfirmPendingExpenseRequest>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(CommandResponse.Success(Unit.Value));
        mediator.Setup(m => m.Send(It.IsAny<DiscardPendingExpenseRequest>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(CommandResponse.Success(Unit.Value));
    }

    [Fact]
    public async Task Save_ConfirmsThatExpenseOfThatUser_WithoutChanges()
    {
        (await Resolve(Tokens.Create(UserId, 42))).IsSuccess.Should().BeTrue();

        currentUser.Verify(c => c.BeginUserScope(UserId), Times.Once);
        mediator.Verify(m => m.Send(
            It.Is<ConfirmPendingExpenseRequest>(r => r.PendingExpenseId == 42 && r.Amount == null && r.CategoryId == null),
            It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task Discard_DiscardsThatExpense()
    {
        (await Resolve(Tokens.Create(UserId, 42), discard: true)).IsSuccess.Should().BeTrue();

        mediator.Verify(m => m.Send(
            It.Is<DiscardPendingExpenseRequest>(r => r.PendingExpenseId == 42), It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task ATamperedTokenOrAnotherKindOfToken_IsRejected()
    {
        var token = Tokens.Create(UserId, 42);
        var parts = token.Split('.');
        string[] invalid =
        [
            token.Replace(UserId.ToString("N"), Guid.NewGuid().ToString("N")),
            $"{parts[0]}.43.{parts[2]}",
            $"{parts[0]}.{parts[1]}.",
            "",
            new PendingAlarmTokenService(configuration).Create(UserId, new DateOnly(2026, 12, 1)),
        ];

        foreach (var value in invalid)
            (await Resolve(value)).IsFailure.Should().BeTrue();

        mediator.VerifyNoOtherCalls();
    }

    [Theory]
    [InlineData(true, false)] // Ya es un gasto: no se descarta.
    [InlineData(false, true)]
    public async Task Discard_OnlyWhatIsNotAnExpenseYet(bool confirmed, bool succeeds)
    {
        var pending = PendingExpense.Create("correo-1", "WONG", 50m, new DateTime(2026, 12, 1), Currency.PEN);
        if (confirmed) pending.Confirm(7);

        var repository = new Mock<IPendingExpenseRepository>();
        repository.Setup(r => r.GetByIdForUpdateAsync(42)).ReturnsAsync(pending);
        var unitOfWork = new Mock<IUnitOfWork>();
        unitOfWork
            .Setup(u => u.ExecuteInTransactionAsync(It.IsAny<Func<Task<CommandResponse<Unit>>>>()))
            .Returns((Func<Task<CommandResponse<Unit>>> operation) => operation());

        var result = await new DiscardPendingExpenseHandler(repository.Object, unitOfWork.Object)
            .Handle(new DiscardPendingExpenseRequest { PendingExpenseId = 42 }, CancellationToken.None);

        result.IsSuccess.Should().Be(succeeds);
        pending.Status.Should().Be(confirmed ? PendingExpenseStatus.Confirmed : PendingExpenseStatus.Discarded);
    }

    private Task<CommandResponse<Unit>> Resolve(string token, bool discard = false)
        => new ResolvePendingExpenseByTokenHandler(Tokens, currentUser.Object, mediator.Object)
            .Handle(new ResolvePendingExpenseByTokenRequest { Token = token, Discard = discard }, CancellationToken.None);
}
