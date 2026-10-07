using CobraBotPro.Infrastructure.GmailManagement.Parsing;
using FluentAssertions;
using Microsoft.Extensions.Logging.Abstractions;

namespace CobraBotPro.Application.Tests.GmailServices;

public class BankEmailParserServiceTests
{
    // Sin LLM: estos miembros solo miran las plantillas.
    private readonly BankEmailParserService service = new(
        [new BcpTemplate(), new YapeTemplate()], null!, NullLogger<BankEmailParserService>.Instance);

    [Fact]
    public void SenderDomains_AreTheOnesOfEveryTemplate()
        => service.SenderDomains.Should().Equal("notificacionesbcp.com.pe", "viabcp.com", "bcp.com.pe", "yape.pe", "yape.com.pe");

    [Fact]
    public void IsKnownSender_OnlyForBankSenders()
    {
        service.IsKnownSender("Servicio de Notificaciones BCP <notificaciones@notificacionesbcp.com.pe>").Should().BeTrue();
        service.IsKnownSender("Yo <yo@gmail.com>").Should().BeFalse();
    }
}
