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

    private void ParseAs(string description)
        => parser.Setup(p => p.ParseAsync(It.IsAny<string>(), It.IsAny<string>(), It.IsAny<string>(), It.IsAny<string>(), It.IsAny<DateTime>(), It.IsAny<bool>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(new ParsedBankTransaction(true, description, 10m, DateTime.UtcNow.Date, "PEN", "BCP"));

    private async Task StageEmailWithSubject(string subject)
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
            Mock.Of<IPushNotificationService>());

        await ingestor.StageAsync(
            [new EmailMessage("<id@bcp>", "BCP <notificaciones@notificacionesbcp.com.pe>", subject, "cuerpo", DateTime.UtcNow)],
            CancellationToken.None);
    }
}
