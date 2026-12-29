using CobraBotPro.Application.PendingExpenseServices.Common;
using CobraBotPro.Application.Services;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using FluentAssertions;
using Moq;

namespace CobraBotPro.Application.Tests.PendingExpenseServices;

/// <summary>
/// Un valor que no entra en su columna hace fallar SaveChanges, y la fuente reintenta ese correo sin fin:
/// lo que viene del correo se corta antes de guardarlo. El asunto no va al detalle: queda vacío para el usuario.
/// </summary>
public class BankEmailIngestorTests
{
    private readonly Mock<IBankEmailParserService> parser = new();
    private readonly List<PendingExpense> created = [];

    [Fact]
    public async Task LongDescription_IsCutToFitTheColumn()
    {
        ParseAs(new string('a', 700));

        await StageEmailWithSubject("Consumo");

        created.Single().Description.Should().HaveLength(500);
    }

    [Fact]
    public async Task Detail_IsLeftEmptyForTheUser()
    {
        ParseAs("Starbucks");

        await StageEmailWithSubject("Realizaste un consumo con tu Tarjeta");

        created.Single().Detail.Should().BeNull();
    }

    [Fact]
    public async Task Cut_DoesNotSplitAnEmoji()
    {
        // El emoji ocupa las posiciones 499 y 500: cortar en 500 dejaría medio par sustituto.
        ParseAs(new string('a', 499) + "😀 y más texto");

        await StageEmailWithSubject("Consumo");

        created.Single().Description.Should().Be(new string('a', 499));
    }

    [Fact]
    public async Task TimeAndEmail_AreKeptSoTheUserCanRecallTheConsumption()
    {
        ParseAs("Starbucks", new TimeOnly(14, 32));

        await StageEmailWithSubject("Realizaste un consumo con tu Tarjeta", html: "<p>Consumo en Starbucks</p>");

        var pending = created.Single();
        pending.Time.Should().Be(new TimeOnly(14, 32));
        pending.Email.Should().NotBeNull();
        pending.Email!.Subject.Should().Be("Realizaste un consumo con tu Tarjeta");
        pending.Email.Html.Should().Be("<p>Consumo en Starbucks</p>");
        pending.Email.Text.Should().Be("cuerpo");
    }

    [Fact]
    public async Task HugeHtml_IsNotKept_TheTextIsShownInstead()
    {
        ParseAs("Starbucks");

        await StageEmailWithSubject("Consumo", html: new string('a', 600 * 1024));

        created.Single().Email!.Html.Should().BeNull();
        created.Single().Email!.Text.Should().Be("cuerpo");
    }

    private void ParseAs(string description, TimeOnly? time = null)
        => parser.Setup(p => p.ParseAsync(It.IsAny<string>(), It.IsAny<string>(), It.IsAny<string>(), It.IsAny<string>(), It.IsAny<DateTime>(), It.IsAny<bool>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(new ParsedBankTransaction(true, description, 10m, DateTime.UtcNow.Date, "PEN", "BCP", Time: time));

    private async Task StageEmailWithSubject(string subject, string? html = null)
    {
        var pendingRepository = new Mock<IPendingExpenseRepository>();
        pendingRepository.Setup(r => r.CreateAsync(It.IsAny<PendingExpense>()))
            .Callback<PendingExpense>(created.Add)
            .Returns(Task.CompletedTask);

        var expenses = new Mock<IExpenseRepository>();
        expenses.Setup(r => r.GetExpensesByUserAsync(It.IsAny<DateTime?>(), It.IsAny<DateTime?>())).ReturnsAsync([]);

        var ingestor = new BankEmailIngestor(
            parser.Object,
            pendingRepository.Object,
            expenses.Object,
            Mock.Of<IPaymentMethodRepository>(),
            Mock.Of<IUserSettingsRepository>(),
            Mock.Of<IPushNotificationService>(),
            Mock.Of<IPendingExpenseTokenService>());

        await ingestor.StageAsync(
            [new EmailMessage("<id@bcp>", "BCP <notificaciones@notificacionesbcp.com.pe>", subject, "cuerpo", DateTime.UtcNow, html)],
            CancellationToken.None);
    }
}
