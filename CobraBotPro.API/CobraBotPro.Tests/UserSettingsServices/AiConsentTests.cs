using CobraBotPro.Application.PendingExpenseServices.Common;
using CobraBotPro.Application.Services;
using CobraBotPro.Application.UserSettingsServices.SetAiConsent.RequestAndHandler;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using FluentAssertions;
using Moq;

namespace CobraBotPro.Application.Tests.UserSettingsServices;

/// <summary>
/// El permiso para que los datos del usuario vayan a la IA: lo da en la app (Apple lo exige antes de compartirlos)
/// y decide también si un correo del banco que la plantilla no entiende puede ir al LLM.
/// </summary>
public class AiConsentTests
{
    private readonly UserSettings settings = UserSettings.CreateDefault();

    [Fact]
    public async Task Accepting_SavesWhen_AndAcceptingAgainKeepsTheFirstDate()
    {
        await SetConsent(true);
        var firstAcceptance = settings.AiConsentAt;

        await SetConsent(true);

        firstAcceptance.Should().NotBeNull();
        settings.AiConsentAt.Should().Be(firstAcceptance);
    }

    [Fact]
    public async Task Revoking_ClearsIt()
    {
        await SetConsent(true);

        await SetConsent(false);

        settings.AiConsentAt.Should().BeNull();
    }

    [Theory]
    [InlineData(true)]
    [InlineData(false)]
    public async Task BankEmails_MayGoToTheLlmOnlyWithConsent(bool accepted)
    {
        settings.SetAiConsent(accepted, DateTime.UtcNow);
        var parser = new Mock<IBankEmailParserService>();

        await CreateIngestor(parser.Object).StageAsync(
            [new EmailMessage("<id@bcp>", "BCP <notificaciones@notificacionesbcp.com.pe>", "Consumo", "cuerpo", DateTime.UtcNow)],
            CancellationToken.None);

        parser.Verify(p => p.ParseAsync(
            It.IsAny<string>(), It.IsAny<string>(), It.IsAny<string>(), It.IsAny<string>(), It.IsAny<DateTime>(),
            accepted, It.IsAny<CancellationToken>()));
    }

    private Task SetConsent(bool accepted)
        => new SetAiConsentHandler(SettingsRepository(), Mock.Of<IUnitOfWork>())
            .Handle(new SetAiConsentRequest { Accepted = accepted }, CancellationToken.None);

    private BankEmailIngestor CreateIngestor(IBankEmailParserService parser)
    {
        var expenses = new Mock<IExpenseRepository>();
        expenses.Setup(r => r.GetExpensesByUserAsync(It.IsAny<DateTime?>(), It.IsAny<DateTime?>())).ReturnsAsync([]);

        return new BankEmailIngestor(
            parser,
            Mock.Of<IPendingExpenseRepository>(),
            expenses.Object,
            Mock.Of<IPaymentMethodRepository>(),
            SettingsRepository(),
            Mock.Of<IPushNotificationService>(),
            Mock.Of<IPendingExpenseTokenService>());
    }

    private IUserSettingsRepository SettingsRepository()
    {
        var repository = new Mock<IUserSettingsRepository>();
        repository.Setup(r => r.GetByUserIdAsync()).ReturnsAsync(settings);
        return repository.Object;
    }
}
