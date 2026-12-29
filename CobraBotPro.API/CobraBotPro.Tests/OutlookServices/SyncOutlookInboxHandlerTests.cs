using CobraBotPro.Application.OutlookServices.Common;
using CobraBotPro.Application.OutlookServices.SyncOutlookInbox.RequestAndHandler;
using CobraBotPro.Application.PendingExpenseServices.Common;
using CobraBotPro.Application.Services;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using FluentAssertions;
using Microsoft.Extensions.Logging.Abstractions;
using Moq;

namespace CobraBotPro.Application.Tests.OutlookServices;

public class SyncOutlookInboxHandlerTests
{
    private const string BcpSender = "Servicio de Notificaciones BCP <notificaciones@notificacionesbcp.com.pe>";

    private readonly OutlookConnection connection = OutlookConnection.Create("yo@hotmail.com", "token-cifrado");
    private readonly Mock<IOutlookMailService> mail = new();
    private readonly Mock<IBankEmailParserService> parser = new();
    private readonly Mock<IPendingExpenseRepository> pendingRepository = new();
    private readonly List<PendingExpense> createdPending = [];
    private readonly OutlookSubscription renewed = new("sub-1", DateTime.UtcNow.AddDays(7));

    public SyncOutlookInboxHandlerTests()
    {
        connection.UpdateSubscription("sub-1", DateTime.UtcNow.AddDays(3));

        mail.Setup(s => s.RenewSubscriptionAsync("access-token", "sub-1", It.IsAny<CancellationToken>())).ReturnsAsync(renewed);
        mail.Setup(s => s.ListMessagesReceivedSinceAsync("access-token", It.IsAny<DateTime>(), It.IsAny<CancellationToken>())).ReturnsAsync([]);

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
    public async Task Subscription_IsRenewedWithTheFreshToken()
    {
        await Handle(new SyncOutlookInboxRequest());

        connection.SubscriptionId.Should().Be("sub-1");
        connection.SubscriptionExpiration.Should().Be(renewed.Expiration);
        mail.Verify(s => s.CreateSubscriptionAsync(It.IsAny<string>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task SubscriptionThatGraphAlreadyDeleted_IsCreatedAgain()
    {
        mail.Setup(s => s.RenewSubscriptionAsync(It.IsAny<string>(), It.IsAny<string>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync((OutlookSubscription?)null);
        mail.Setup(s => s.CreateSubscriptionAsync("access-token", It.IsAny<CancellationToken>()))
            .ReturnsAsync(new OutlookSubscription("sub-2", DateTime.UtcNow.AddDays(7)));

        await Handle(new SyncOutlookInboxRequest());

        connection.SubscriptionId.Should().Be("sub-2");
    }

    [Fact]
    public async Task SubscriptionRemovedNotice_CreatesANewOneWithoutTryingToRenewIt()
    {
        mail.Setup(s => s.CreateSubscriptionAsync("access-token", It.IsAny<CancellationToken>()))
            .ReturnsAsync(new OutlookSubscription("sub-2", DateTime.UtcNow.AddDays(7)));

        await Handle(SyncOutlookInboxRequest.ForLifecycleEvent("subscriptionRemoved")!);

        connection.SubscriptionId.Should().Be("sub-2");
        mail.Verify(s => s.RenewSubscriptionAsync(It.IsAny<string>(), It.IsAny<string>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public void EveryLifecycleNotice_IsHandledBySyncing()
    {
        SyncOutlookInboxRequest.ForLifecycleEvent("reauthorizationRequired")!.RecreateSubscription.Should().BeFalse();
        SyncOutlookInboxRequest.ForLifecycleEvent("missed")!.RecreateSubscription.Should().BeFalse();
        SyncOutlookInboxRequest.ForLifecycleEvent("subscriptionRemoved")!.RecreateSubscription.Should().BeTrue();
        SyncOutlookInboxRequest.ForLifecycleEvent("algoNuevo").Should().BeNull();
    }

    [Fact]
    public async Task CatchUp_IngestsTheBankEmailsSinceTheLastSync()
    {
        var lastSync = DateTime.UtcNow.AddHours(-2);
        connection.MarkSynced(lastSync);
        SetupInbox(("m1", BcpSender, "abc@bcp"), ("m2", "Amazon.com <pedidos@amazon.com>", "pedido@amazon.com"));

        var created = await Handle(new SyncOutlookInboxRequest());

        created.Should().Be(1);
        createdPending.Single().ExternalId.Should().Be("abc@bcp");
        // Unos minutos de margen hacia atrás: Graph fecha los correos con su propio reloj.
        mail.Verify(s => s.ListMessagesReceivedSinceAsync("access-token", lastSync.AddMinutes(-5), It.IsAny<CancellationToken>()));
        mail.Verify(s => s.GetMessageAsync(It.IsAny<string>(), "m2", It.IsAny<CancellationToken>()), Times.Never);
        connection.LastSyncedAt.Should().BeCloseTo(DateTime.UtcNow, TimeSpan.FromSeconds(5));
    }

    [Fact]
    public async Task CatchUp_NeverGoesBackMoreThanAWeek()
    {
        connection.MarkSynced(DateTime.UtcNow.AddDays(-30));

        await Handle(new SyncOutlookInboxRequest());

        mail.Verify(s => s.ListMessagesReceivedSinceAsync(
            "access-token",
            It.Is<DateTime>(since => Math.Abs((since - DateTime.UtcNow.AddDays(-7)).TotalMinutes) < 1),
            It.IsAny<CancellationToken>()));
    }

    [Fact]
    public async Task FailingSubscription_DoesNotStopTheCatchUp()
    {
        mail.Setup(s => s.RenewSubscriptionAsync(It.IsAny<string>(), It.IsAny<string>(), It.IsAny<CancellationToken>()))
            .ThrowsAsync(new HttpRequestException("Graph respondió 503"));
        SetupInbox(("m1", BcpSender, "abc@bcp"));

        var created = await Handle(new SyncOutlookInboxRequest());

        created.Should().Be(1);
    }

    private void SetupInbox(params (string Id, string From, string InternetMessageId)[] emails)
    {
        mail.Setup(s => s.ListMessagesReceivedSinceAsync("access-token", It.IsAny<DateTime>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(emails.Select(e => new OutlookMessageHeader(e.Id, e.From, e.InternetMessageId)).ToList());

        foreach (var (id, from, internetMessageId) in emails)
        {
            mail.Setup(s => s.GetMessageAsync("access-token", id, It.IsAny<CancellationToken>()))
                .ReturnsAsync(new EmailMessage(internetMessageId, from, "Realizaste un consumo", "S/ 6.50", DateTime.UtcNow));
        }
    }

    private Task<int> Handle(SyncOutlookInboxRequest request)
    {
        var connections = new Mock<IOutlookConnectionRepository>();
        connections.Setup(r => r.GetForCurrentUserAsync()).ReturnsAsync(connection);

        var oauth = new Mock<IMicrosoftOAuthService>();
        oauth.Setup(s => s.RefreshAsync(It.IsAny<string>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(new MicrosoftTokenResult("access-token", "refresh-token-nuevo"));

        var tokenProtector = new Mock<ITokenProtector>();
        tokenProtector.Setup(p => p.Unprotect(It.IsAny<string>())).Returns("refresh-token");
        tokenProtector.Setup(p => p.Protect(It.IsAny<string>())).Returns((string plain) => $"cifrado:{plain}");

        var expenses = new Mock<IExpenseRepository>();
        expenses.Setup(r => r.GetExpensesByUserAsync(It.IsAny<DateTime?>(), It.IsAny<DateTime?>())).ReturnsAsync([]);

        var push = Mock.Of<IPushNotificationService>();
        var unitOfWork = Mock.Of<IUnitOfWork>();

        var ingestor = new BankEmailIngestor(
            parser.Object,
            pendingRepository.Object,
            expenses.Object,
            Mock.Of<IPaymentMethodRepository>(),
            Mock.Of<IUserSettingsRepository>(),
            push,
            Mock.Of<IPendingExpenseTokenService>());

        var handler = new SyncOutlookInboxHandler(
            connections.Object,
            new OutlookAccess(oauth.Object, tokenProtector.Object, push, unitOfWork, NullLogger<OutlookAccess>.Instance),
            mail.Object,
            new OutlookBankEmails(mail.Object, parser.Object, pendingRepository.Object),
            ingestor,
            unitOfWork,
            NullLogger<SyncOutlookInboxHandler>.Instance);

        return handler.Handle(request, CancellationToken.None);
    }
}
