using CobraBotPro.Application.EmailForwardingServices.IngestForwardedEmail.RequestAndHandler;
using CobraBotPro.Application.PendingExpenseServices.Common;
using CobraBotPro.Application.Services;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using FluentAssertions;
using Microsoft.Extensions.Logging.Abstractions;
using Moq;

namespace CobraBotPro.Application.Tests.EmailForwardingServices;

public class IngestForwardedEmailHandlerTests
{
    private const string BcpSender = "Servicio de Notificaciones BCP <notificaciones@notificacionesbcp.com.pe>";

    private readonly EmailForwardingAddress address = EmailForwardingAddress.Create();
    private readonly Mock<IBankEmailParserService> parser = new();
    private readonly Mock<IPendingExpenseRepository> pendingRepository = new();
    private readonly Mock<IPushNotificationService> push = new();
    private readonly List<PendingExpense> createdPending = [];

    public IngestForwardedEmailHandlerTests()
    {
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
    public async Task GmailConfirmation_IsKeptForTheAppAndPushed()
    {
        var created = await Handle(new EmailMessage(
            "<conf@google.com>",
            "Gmail Team <forwarding-noreply@google.com>",
            "(#593872831) Gmail Forwarding Confirmation - Receive Mail from yo@gmail.com",
            "Confirmation code: 593872831\nhttps://mail-settings.google.com/mail/vf-%5BABC%5D-k7f3",
            DateTime.UtcNow));

        created.Should().Be(0);
        address.ConfirmationCode.Should().Be("593872831");
        address.ConfirmationUrl.Should().Be("https://mail-settings.google.com/mail/vf-%5BABC%5D-k7f3");
        address.ConfirmationRequestedBy.Should().Be("yo@gmail.com");
        address.AwaitsConfirmation.Should().BeTrue();

        parser.Verify(p => p.ParseAsync(It.IsAny<string>(), It.IsAny<string>(), It.IsAny<string>(), It.IsAny<string>(), It.IsAny<DateTime>(), It.IsAny<bool>(), It.IsAny<CancellationToken>()), Times.Never);
        push.Verify(p => p.SendToCurrentUserAsync(
            "Confirma el reenvío de Gmail", It.Is<string>(b => b.Contains("yo@gmail.com")), It.IsAny<object?>(), It.IsAny<int?>(),
            It.IsAny<string?>(), It.IsAny<bool>(), It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task EmailForwardedByTheFilter_BecomesAPendingExpense()
    {
        var created = await Handle(new EmailMessage("<abc@bcp>", BcpSender, "Realizaste un consumo", "S/ 6.50", DateTime.UtcNow));

        created.Should().Be(1);
        createdPending.Single().ExternalId.Should().Be("<abc@bcp>");
        address.LastEmailReceivedAt.Should().NotBeNull();
        parser.Verify(p => p.ParseAsync(BcpSender, "Realizaste un consumo", "S/ 6.50", "PEN", It.IsAny<DateTime>(), It.IsAny<bool>(), It.IsAny<CancellationToken>()));
        push.Verify(p => p.SendToCurrentUserAsync(
            "Nuevo consumo", It.IsAny<string>(), It.IsAny<object?>(), It.IsAny<int?>(),
            It.IsAny<string?>(), true, It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task EmailForwardedByHand_IsParsedAsTheBanksOriginal()
    {
        await Handle(new EmailMessage(
            "<fwd@mail.gmail.com>",
            "Yo <yo@gmail.com>",
            "Fwd: Realizaste un consumo",
            $"---------- Forwarded message ---------\nFrom: {BcpSender}\nSubject: Realizaste un consumo con tu Tarjeta\nTo: <yo@gmail.com>\nS/ 6.50",
            DateTime.UtcNow));

        parser.Verify(p => p.ParseAsync(BcpSender, "Realizaste un consumo con tu Tarjeta", "S/ 6.50", "PEN", It.IsAny<DateTime>(), It.IsAny<bool>(), It.IsAny<CancellationToken>()));
        createdPending.Single().ExternalId.Should().Be("<fwd@mail.gmail.com>");
    }

    [Fact]
    public async Task RedeliveredEmail_IsNotIngestedTwice()
    {
        pendingRepository.Setup(r => r.GetExistingExternalIdsAsync(It.IsAny<IEnumerable<string>>())).ReturnsAsync(["<abc@bcp>"]);

        var created = await Handle(new EmailMessage("<abc@bcp>", BcpSender, "Realizaste un consumo", "S/ 6.50", DateTime.UtcNow));

        created.Should().Be(0);
        createdPending.Should().BeEmpty();
        push.Invocations.Should().BeEmpty();
    }

    private Task<int> Handle(EmailMessage message)
    {
        var addresses = new Mock<IEmailForwardingAddressRepository>();
        addresses.Setup(r => r.GetForCurrentUserAsync()).ReturnsAsync(address);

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

        var handler = new IngestForwardedEmailHandler(
            addresses.Object,
            pendingRepository.Object,
            parser.Object,
            ingestor,
            push.Object,
            Mock.Of<IUnitOfWork>(),
            NullLogger<IngestForwardedEmailHandler>.Instance);

        return handler.Handle(new IngestForwardedEmailRequest { Message = message }, CancellationToken.None);
    }
}
