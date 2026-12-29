using CobraBotPro.Application.OutlookServices.Common;
using CobraBotPro.Application.OutlookServices.IngestOutlookMessage.RequestAndHandler;
using CobraBotPro.Application.PendingExpenseServices.Common;
using CobraBotPro.Application.Services;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using FluentAssertions;
using Microsoft.Extensions.Logging.Abstractions;
using Moq;

namespace CobraBotPro.Application.Tests.OutlookServices;

public class IngestOutlookMessageHandlerTests
{
    private const string BcpSender = "Servicio de Notificaciones BCP <notificaciones@notificacionesbcp.com.pe>";

    private readonly OutlookConnection connection = OutlookConnection.Create("yo@hotmail.com", "token-cifrado");
    private readonly Mock<IMicrosoftOAuthService> oauth = new();
    private readonly Mock<IOutlookMailService> mail = new();
    private readonly Mock<IBankEmailParserService> parser = new();
    private readonly Mock<IPendingExpenseRepository> pendingRepository = new();
    private readonly Mock<IPushNotificationService> push = new();
    private readonly Mock<IUnitOfWork> unitOfWork = new();
    private readonly List<PendingExpense> createdPending = [];

    public IngestOutlookMessageHandlerTests()
    {
        oauth.Setup(s => s.RefreshAsync("refresh-token", It.IsAny<CancellationToken>()))
            .ReturnsAsync(new MicrosoftTokenResult("access-token", "refresh-token-nuevo"));

        parser.Setup(p => p.IsKnownSender(It.IsAny<string>()))
            .Returns((string from) => from.Contains("notificacionesbcp.com.pe"));
        parser.Setup(p => p.ParseAsync(It.IsAny<string>(), It.IsAny<string>(), It.IsAny<string>(), It.IsAny<string>(), It.IsAny<DateTime>(), It.IsAny<bool>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(new ParsedBankTransaction(true, "IKF 000 CIUDAD 00", 6.50m, new DateTime(2026, 8, 15), "PEN", "BCP"));

        pendingRepository.Setup(r => r.GetExistingExternalIdsAsync(It.IsAny<IEnumerable<string>>())).ReturnsAsync([]);
        pendingRepository.Setup(r => r.CreateAsync(It.IsAny<PendingExpense>()))
            .Callback<PendingExpense>(createdPending.Add)
            .Returns(Task.CompletedTask);
    }

    [Fact]
    public async Task EmailFromTheBank_BecomesAPendingExpense()
    {
        SetupEmail("m1", BcpSender, "abc@bcp");

        var created = await Handle("m1");

        created.Should().Be(1);
        createdPending.Single().ExternalId.Should().Be("abc@bcp");
        push.Verify(p => p.SendToCurrentUserAsync(
            "Nuevo consumo", It.IsAny<string>(), It.IsAny<object?>(), It.IsAny<int?>(),
            It.IsAny<string?>(), true, It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task EmailFromAnyoneElse_IsNeverDownloaded()
    {
        SetupEmail("m1", "Amazon.com <pedidos@amazon.com>", "pedido@amazon.com");

        var created = await Handle("m1");

        created.Should().Be(0);
        mail.Verify(s => s.GetMessageAsync(It.IsAny<string>(), It.IsAny<string>(), It.IsAny<CancellationToken>()), Times.Never);
        push.Invocations.Should().BeEmpty();
    }

    [Fact]
    public async Task RefreshTokenThatMicrosoftJustIssued_IsSavedEvenIfTheEmailWasNotFromTheBank()
    {
        SetupEmail("m1", "Amazon.com <pedidos@amazon.com>", "pedido@amazon.com");

        await Handle("m1");

        connection.EncryptedRefreshToken.Should().Be("cifrado:refresh-token-nuevo");
        unitOfWork.Verify(u => u.SaveChangesAsync(), Times.Once);
    }

    [Fact]
    public async Task EmailAlreadyIngested_IsNotDownloadedAgain()
    {
        SetupEmail("m1", BcpSender, "abc@bcp");
        pendingRepository.Setup(r => r.GetExistingExternalIdsAsync(It.IsAny<IEnumerable<string>>())).ReturnsAsync(["abc@bcp"]);

        var created = await Handle("m1");

        created.Should().Be(0);
        mail.Verify(s => s.GetMessageAsync(It.IsAny<string>(), It.IsAny<string>(), It.IsAny<CancellationToken>()), Times.Never);
        push.Invocations.Should().BeEmpty();
    }

    [Fact]
    public async Task EmailDeletedBeforeProcessing_IsSkipped()
    {
        var created = await Handle("borrado");

        created.Should().Be(0);
        createdPending.Should().BeEmpty();
    }

    [Fact]
    public async Task RevokedAccess_AsksToReconnectOnlyOnce()
    {
        oauth.Setup(s => s.RefreshAsync(It.IsAny<string>(), It.IsAny<CancellationToken>()))
            .ThrowsAsync(new MicrosoftRefreshTokenRevokedException("invalid_grant"));

        await Handle("m1");
        await Handle("m2");

        connection.NeedsReconnect.Should().BeTrue();
        oauth.Verify(s => s.RefreshAsync(It.IsAny<string>(), It.IsAny<CancellationToken>()), Times.Once);
        push.Verify(p => p.SendToCurrentUserAsync(
            "Reconecta tu Outlook", It.IsAny<string>(), It.IsAny<object?>(), It.IsAny<int?>(),
            It.IsAny<string?>(), It.IsAny<bool>(), It.IsAny<CancellationToken>()), Times.Once);
    }

    private void SetupEmail(string id, string from, string internetMessageId)
    {
        mail.Setup(s => s.GetMessageHeaderAsync("access-token", id, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new OutlookMessageHeader(id, from, internetMessageId));
        mail.Setup(s => s.GetMessageAsync("access-token", id, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new EmailMessage(internetMessageId, from, "Realizaste un consumo", "S/ 6.50", DateTime.UtcNow));
    }

    private Task<int> Handle(string messageId)
    {
        var connections = new Mock<IOutlookConnectionRepository>();
        connections.Setup(r => r.GetForCurrentUserAsync()).ReturnsAsync(connection);

        var tokenProtector = new Mock<ITokenProtector>();
        tokenProtector.Setup(p => p.Unprotect(It.IsAny<string>())).Returns("refresh-token");
        tokenProtector.Setup(p => p.Protect(It.IsAny<string>())).Returns((string plain) => $"cifrado:{plain}");

        var expenses = new Mock<IExpenseRepository>();
        expenses.Setup(r => r.GetExpensesByUserAsync(It.IsAny<DateTime?>(), It.IsAny<DateTime?>())).ReturnsAsync([]);

        var ingestor = new BankEmailIngestor(
            parser.Object,
            pendingRepository.Object,
            expenses.Object,
            Mock.Of<IPaymentMethodRepository>(),
            Mock.Of<IUserSettingsRepository>(),
            push.Object,
            Mock.Of<IPendingExpenseTokenService>());

        var handler = new IngestOutlookMessageHandler(
            connections.Object,
            new OutlookAccess(oauth.Object, tokenProtector.Object, push.Object, unitOfWork.Object, NullLogger<OutlookAccess>.Instance),
            mail.Object,
            new OutlookBankEmails(mail.Object, parser.Object, pendingRepository.Object),
            ingestor,
            unitOfWork.Object,
            NullLogger<IngestOutlookMessageHandler>.Instance);

        return handler.Handle(new IngestOutlookMessageRequest { MessageId = messageId }, CancellationToken.None);
    }
}
