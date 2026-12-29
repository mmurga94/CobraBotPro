using CobraBotPro.Application.PendingExpenseServices.Common;
using CobraBotPro.Application.Services;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.Enums;
using CobraBotPro.Domain.RepositoryInterfaces;
using FluentAssertions;
using Moq;

namespace CobraBotPro.Application.Tests.PendingExpenseServices;

/// <summary>
/// Cómo la ingesta convierte la huella que lee la plantilla (<see cref="PaymentSource"/>) en un
/// medio de pago del usuario.
/// </summary>
public class BankEmailIngestorPaymentMethodTests
{
    private readonly Mock<IBankEmailParserService> parser = new();
    private readonly Mock<IPaymentMethodRepository> paymentMethodRepository = new();
    private readonly List<PendingExpense> createdPending = [];
    private readonly List<PaymentMethod> createdPaymentMethods = [];

    [Fact]
    public async Task NewCard_IsCreatedOnceAndSharedByAllItsConsumptions()
    {
        var card = new PaymentSource("bbva|1234", "BBVA ••1234", PaymentMethodType.Card);

        await StageAsync([], ("m1", card), ("m2", card), ("m3", null));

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

        await StageAsync([renamed], ("m1", new PaymentSource("bbva|1234", "BBVA ••1234", PaymentMethodType.Card)));

        createdPaymentMethods.Should().BeEmpty();
        createdPending.Single().PaymentMethod.Should().BeSameAs(renamed);
    }

    private async Task StageAsync(PaymentMethod[] existingPaymentMethods, params (string Id, PaymentSource? Source)[] emails)
    {
        foreach (var (id, source) in emails)
        {
            // El cuerpo es el id, para que cada correo devuelva su propio resultado del parser.
            parser.Setup(p => p.ParseAsync(It.IsAny<string>(), It.IsAny<string>(), id, It.IsAny<string>(), It.IsAny<DateTime>(), It.IsAny<bool>(), It.IsAny<CancellationToken>()))
                .ReturnsAsync(new ParsedBankTransaction(true, "IZI*BODEGA CENTRAL", 10m, DateTime.UtcNow.Date, "PEN", "BBVA", source));
        }

        var pendingRepository = new Mock<IPendingExpenseRepository>();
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
            Mock.Of<IPushNotificationService>(),
            Mock.Of<IPendingExpenseTokenService>());

        await ingestor.StageAsync(
            emails.Select(e => new EmailMessage(e.Id, "procesos@bbva.com.pe", "Consumo", e.Id, DateTime.UtcNow)).ToList(),
            CancellationToken.None);
    }
}
