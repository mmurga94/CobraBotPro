using System.Text.RegularExpressions;
using CobraBotPro.Application.EmailForwardingServices.SendSetupSteps;
using CobraBotPro.Application.EmailForwardingServices.SendSetupSteps.RequestAndHandler;
using CobraBotPro.Application.Services;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using FluentAssertions;
using Moq;

namespace CobraBotPro.Application.Tests.EmailForwardingServices;

public class SendSetupStepsHandlerTests
{
    private readonly Mock<IEmailForwardingAddressRepository> addressRepository = new();
    private readonly Mock<IEmailForwardingDomain> forwardingDomain = new();
    private readonly Mock<IBankEmailParserService> parserService = new();
    private readonly Mock<IEmailSender> emailSender = new();

    public SendSetupStepsHandlerTests()
    {
        forwardingDomain.Setup(d => d.AddressFor(It.IsAny<string>())).Returns<string>(token => $"{token}@cerdito.app");
        parserService.Setup(p => p.SenderDomains).Returns(new[] { "viabcp.com", "bbva.pe" });
    }

    [Fact]
    public async Task SendsTheStepsToTheirEmail_WithTheAddressOnlyWhereItIsPasted()
    {
        var address = EmailForwardingAddress.Create();
        addressRepository.Setup(r => r.GetForCurrentUserAsync()).ReturnsAsync(address);
        OutgoingEmail? sent = null;
        emailSender.Setup(s => s.SendAsync(It.IsAny<OutgoingEmail>(), It.IsAny<CancellationToken>()))
            .Callback<OutgoingEmail, CancellationToken>((email, _) => sent = email)
            .Returns(Task.CompletedTask);

        await Handler().Handle(new SendSetupStepsRequest { To = "yo@gmail.com" }, CancellationToken.None);

        sent.Should().NotBeNull();
        sent!.To.Should().Be("yo@gmail.com");
        sent.Subject.Should().Be(SetupStepsEmail.Subject);

        // Una sola vez, en el paso 1.5: en el HTML lo que es solo suyo va aparte, más grande.
        Regex.Matches(sent.Html, Regex.Escape(address.Token)).Should().HaveCount(1);
        sent.Html.Should().Contain($">{address.Token}</span><span");
        Regex.Matches(sent.Text, Regex.Escape($"{address.Token}@cerdito.app")).Should().HaveCount(1);
        sent.Text.Should().MatchRegex($@"1\.5 [^\n]*\n\n    {Regex.Escape(address.Token)}@cerdito\.app\n");

        // Los correos de los bancos para «De», de las plantillas. Los pasos van en el correo, no en la web.
        sent.Html.Should().Contain("viabcp.com OR bbva.pe");
        sent.Text.Should().Contain("    viabcp.com OR bbva.pe");
        sent.Html.Should().NotContain("conectar-gmail.html");
        sent.Text.Should().NotContain("http");
    }

    [Fact]
    public async Task WithoutAnAddress_Throws()
    {
        addressRepository.Setup(r => r.GetForCurrentUserAsync()).ReturnsAsync((EmailForwardingAddress?)null);

        var act = () => Handler().Handle(new SendSetupStepsRequest { To = "yo@gmail.com" }, CancellationToken.None);

        await act.Should().ThrowAsync<InvalidOperationException>();
        emailSender.Verify(s => s.SendAsync(It.IsAny<OutgoingEmail>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    private SendSetupStepsHandler Handler()
        => new(addressRepository.Object, forwardingDomain.Object, parserService.Object, emailSender.Object);
}
