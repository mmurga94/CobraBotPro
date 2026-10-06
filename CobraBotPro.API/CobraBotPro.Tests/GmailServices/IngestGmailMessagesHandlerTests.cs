using CobraBotPro.Application.GmailServices.IngestGmailMessages.RequestAndHandler;
using CobraBotPro.Application.PendingExpenseServices.Common;
using CobraBotPro.Application.Services;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.Enums;
using CobraBotPro.Domain.RepositoryInterfaces;
using FluentAssertions;
using Microsoft.Extensions.Logging.Abstractions;
using Moq;

namespace CobraBotPro.Application.Tests.GmailServices;

/// <summary>
/// Cómo la ingesta convierte la huella que lee la plantilla (<see cref="PaymentSource"/>) en un
/// medio de pago del usuario.
/// </summary>
public class IngestGmailMessagesHandlerTests
{
    private readonly Mock<IGmailApiService> gmail = new();
    private readonly Mock<IBankEmailParserService> parser = new();
    private readonly Mock<IPaymentMethodRepository> paymentMethodRepository = new();
    private readonly List<PendingExpense> createdPending = [];
    private readonly List<PaymentMethod> createdPaymentMethods = [];

    [Fact]
    public async Task NewCard_IsCreatedOnceAndSharedByAllItsConsumptions()
    {
        var card = new PaymentSource("bbva|1234", "BBVA ••1234", PaymentMethodType.Card);
        SetupEmails(("m1", card), ("m2", card), ("m3", null));

        await CreateHandler().Handle(new IngestGmailMessagesRequest(), CancellationToken.None);

        var created = createdPaymentMethods.Should().ContainSingle().Subject;
        created.Name.Should().Be("BBVA ••1234");
        created.Type.Should().Be(PaymentMethodType.Card);
        created.MatchKey.Should().Be("bbva|1234");

        // El correo sin huella queda sin medio de pago: es opcional.
        createdPending.Select(p => p.PaymentMethod).Should().Equal(created, created, null);
    }

    [Fact]
    public async Task KnownCard_IsReusedWithTheNameAndTypeTheUserGaveIt()
    {
        var renamed = PaymentMethod.Create("Mi Visa", PaymentMethodType.CreditCard, "bbva|1234");
        SetupEmails(("m1", new PaymentSource("bbva|1234", "BBVA ••1234", PaymentMethodType.Card)));

        await CreateHandler(renamed).Handle(new IngestGmailMessagesRequest(), CancellationToken.None);

        createdPaymentMethods.Should().BeEmpty();
        createdPending.Single().PaymentMethod.Should().BeSameAs(renamed);
    }

    private void SetupEmails(params (string Id, PaymentSource? Source)[] emails)
    {
        gmail.Setup(s => s.ListBankSenderMessageIdsAsync(It.IsAny<string>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(emails.Select(e => e.Id).ToList());

        foreach (var (id, source) in emails)
        {
            // El cuerpo es el id, para que cada correo devuelva su propio resultado del parser.
            gmail.Setup(s => s.GetMessageAsync(It.IsAny<string>(), id, It.IsAny<CancellationToken>()))
                .ReturnsAsync(new EmailMessage(id, "procesos@bbva.com.pe", "Consumo", id, DateTime.UtcNow));

            parser.Setup(p => p.ParseAsync(It.IsAny<string>(), It.IsAny<string>(), id, It.IsAny<string>(), It.IsAny<DateTime>(), It.IsAny<CancellationToken>()))
                .ReturnsAsync(new ParsedBankTransaction(true, "IZI*BODEGA CENTRAL", 10m, DateTime.UtcNow.Date, "PEN", "BBVA", source));
        }
    }

    private IngestGmailMessagesHandler CreateHandler(params PaymentMethod[] existingPaymentMethods)
    {
        var connections = new Mock<IGmailConnectionRepository>();
        connections.Setup(r => r.GetForCurrentUserAsync()).ReturnsAsync(GmailConnection.Create("yo@gmail.com", "token-cifrado"));

        var oauth = new Mock<IGoogleOAuthService>();
        oauth.Setup(s => s.GetAccessTokenAsync(It.IsAny<string>(), It.IsAny<CancellationToken>())).ReturnsAsync("access-token");

        var tokenProtector = new Mock<ITokenProtector>();
        tokenProtector.Setup(p => p.Unprotect(It.IsAny<string>())).Returns("refresh-token");

        // Sin historyId guardado, la ingesta lista los correos por remitente.
        gmail.Setup(s => s.GetProfileAsync(It.IsAny<string>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(new GmailProfile("yo@gmail.com", 100));

        var pendingRepository = new Mock<IPendingExpenseRepository>();
        pendingRepository.Setup(r => r.GetExistingExternalIdsAsync(It.IsAny<IEnumerable<string>>())).ReturnsAsync([]);
        pendingRepository.Setup(r => r.CreateAsync(It.IsAny<PendingExpense>()))
            .Callback<PendingExpense>(createdPending.Add)
            .Returns(Task.CompletedTask);

        paymentMethodRepository.Setup(r => r.GetByUserAsync()).ReturnsAsync(existingPaymentMethods);
        paymentMethodRepository.Setup(r => r.CreateAsync(It.IsAny<PaymentMethod>()))
            .ReturnsAsync((PaymentMethod method) =>
            {
                createdPaymentMethods.Add(method);
                return method;
            });

        var expenses = new Mock<IExpenseRepository>();
        expenses.Setup(r => r.GetExpensesByUserAsync(It.IsAny<DateTime?>(), It.IsAny<DateTime?>())).ReturnsAsync([]);

        var ingestor = new BankEmailIngestor(
            parser.Object,
            pendingRepository.Object,
            expenses.Object,
            paymentMethodRepository.Object,
            Mock.Of<IUserSettingsRepository>(),
            Mock.Of<IPushNotificationService>());

        return new IngestGmailMessagesHandler(
            connections.Object,
            oauth.Object,
            gmail.Object,
            pendingRepository.Object,
            ingestor,
            tokenProtector.Object,
            Mock.Of<IPushNotificationService>(),
            Mock.Of<IUnitOfWork>(),
            NullLogger<IngestGmailMessagesHandler>.Instance);
    }
}
