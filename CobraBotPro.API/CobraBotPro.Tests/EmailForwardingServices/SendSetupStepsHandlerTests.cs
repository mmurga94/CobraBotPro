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
    private readonly Mock<IEmailSender> emailSender = new();

    public SendSetupStepsHandlerTests()
    {
        forwardingDomain.Setup(d => d.AddressFor(It.IsAny<string>())).Returns<string>(token => $"{token}@cerdito.app");
    }

    [Fact]
    public async Task SendsTheUsersAddressAndTheGuideToTheirEmail()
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
        sent.Text.Should().Contain($"{address.Token}@cerdito.app").And.Contain(SetupStepsEmail.GuideUrl);
        // En el HTML lo que es solo suyo va aparte, más grande.
        sent.Html.Should().Contain($">{address.Token}</span><span").And.Contain($"href=\"{SetupStepsEmail.GuideUrl}\"");
    }

    [Fact]
    public async Task WithoutAnAddress_Throws()
    {
        addressRepository.Setup(r => r.GetForCurrentUserAsync()).ReturnsAsync((EmailForwardingAddress?)null);

        var act = () => Handler().Handle(new SendSetupStepsRequest { To = "yo@gmail.com" }, CancellationToken.None);

        await act.Should().ThrowAsync<InvalidOperationException>();
        emailSender.Verify(s => s.SendAsync(It.IsAny<OutgoingEmail>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    private SendSetupStepsHandler Handler() => new(addressRepository.Object, forwardingDomain.Object, emailSender.Object);
}
