using CobraBotPro.Application.DebtorServices.GetWhatsAppMessage.RequestAndHandler;
using CobraBotPro.Domain.DebtorAggregate;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.Enums;
using CobraBotPro.Domain.RepositoryInterfaces;
using CobraBotPro.Domain.RepositoryInterfaces.Params;
using FluentAssertions;
using Moq;

namespace CobraBotPro.Application.Tests.DebtorServices;

public class GetWhatsAppMessageHandlerTests
{
    private readonly Mock<IDebtorRepository> _debtors = new();
    private readonly Mock<IAccountsReceivableRepository> _accounts = new();
    private readonly Mock<IUserSettingsRepository> _settings = new();

    private GetWhatsAppMessageHandler CreateHandler(Currency? localCurrency = null)
    {
        _debtors.Setup(x => x.GetDebtorByIdAync(1)).ReturnsAsync(Debtor.Create("María", "987654321").Entity);
        _accounts
            .Setup(x => x.GetAccountsReceivableByDebtorIdAsync(It.IsAny<GetByDebtorIdParams>()))
            .ReturnsAsync([
                new AccountsReceivable(1, "Almuerzo", 45.5m, null),
                new AccountsReceivable(1, "Taxi", 20m, null),
            ]);
        UserSettings? settings = null;
        if (localCurrency is { } currency)
        {
            settings = UserSettings.CreateDefault();
            settings.UpdateLocalCurrency(currency);
        }
        _settings.Setup(x => x.GetByUserIdAsync()).ReturnsAsync(settings);
        return new GetWhatsAppMessageHandler(_debtors.Object, _accounts.Object, _settings.Object);
    }

    [Fact]
    public async Task Sin_parametros_queda_como_antes_con_soles_y_la_firma()
    {
        var response = await CreateHandler().Handle(new GetWhatsAppMessageRequest { DebtorId = 1 }, default);

        response.Message.Should().Be(
            "Hola María,\n\nTienes 2 cuentas pendiente(s):\n\nDetalle:\n" +
            "• Almuerzo - Saldo: S/ 45.50\n• Taxi - Saldo: S/ 20.00\n\nTotal: S/ 65.50.\n\n" +
            "Este mensaje fue enviado con CobraBotPro App.");
        response.WhatsAppUrl.Should().StartWith("https://wa.me/51987654321?text=");
    }

    [Fact]
    public async Task Sin_firma_y_con_la_moneda_del_usuario()
    {
        var response = await CreateHandler(Currency.MXN)
            .Handle(new GetWhatsAppMessageRequest { DebtorId = 1, IncludeSignature = false }, default);

        response.Message.Should().Contain("• Almuerzo - Saldo: MX$ 45.50");
        response.Message.Should().EndWith("Total: MX$ 65.50.");
        response.Message.Should().NotContain("CobraBotPro");
    }

    [Fact]
    public async Task Con_fecha_pide_lo_que_vence_hasta_esa_fecha_y_lo_dice_asi()
    {
        var response = await CreateHandler().Handle(
            new GetWhatsAppMessageRequest { DebtorId = 1, DueDate = new DateOnly(2026, 12, 31), IncludeSignature = false },
            default);

        _accounts.Verify(x => x.GetAccountsReceivableByDebtorIdAsync(It.Is<GetByDebtorIdParams>(p =>
            p.DebtorId == 1 && p.DueDate == new DateOnly(2026, 12, 31) && p.IsPaid == false)));
        response.Message.Should().Contain("Tienes 2 cuentas pendiente(s) que vencen hasta el 31/12/2026:");
        response.Message.Should().EndWith("Total: S/ 65.50.");
    }
}
