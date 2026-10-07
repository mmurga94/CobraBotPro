using System.Text;
using CobraBotPro.Application.EmailForwardingServices.IngestForwardedEmail.RequestAndHandler;
using CobraBotPro.Application.Services;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using CobraBotPro.Infrastructure.EmailForwardingManagement;
using FluentAssertions;
using MediatR;
using Microsoft.Extensions.Logging.Abstractions;
using Moq;

namespace CobraBotPro.Application.Tests.EmailForwardingServices;

public class InboundEmailWebhookServiceTests
{
    private readonly Mock<IEmailForwardingAddressRepository> addresses = new();
    private readonly Mock<ICurrentUserService> currentUser = new();
    private readonly Mock<IMediator> mediator = new();

    [Fact]
    public async Task UnknownRecipient_IsRejectedWithoutProcessingTheEmail()
    {
        var result = await CreateService().ProcessAsync("nadie@gastos.ejemplo.com", Stream.Null);

        result.Should().Be(InboundEmailResult.UnknownRecipient);
        mediator.Invocations.Should().BeEmpty();
    }

    [Fact]
    public async Task KnownRecipient_IsIngestedAsItsOwner()
    {
        var address = EmailForwardingAddress.Create();
        address.UserId = Guid.NewGuid();
        addresses.Setup(r => r.GetByTokenAsync(address.Token)).ReturnsAsync(address);
        currentUser.Setup(c => c.BeginUserScope(address.UserId)).Returns(Mock.Of<IDisposable>());

        IngestForwardedEmailRequest? sent = null;
        mediator.Setup(m => m.Send(It.IsAny<IngestForwardedEmailRequest>(), It.IsAny<CancellationToken>()))
            .Callback<IRequest<int>, CancellationToken>((request, _) => sent = (IngestForwardedEmailRequest)request)
            .ReturnsAsync(1);

        var raw = "From: Yape <notificaciones@yape.pe>\r\nSubject: Yapeaste\r\nMessage-ID: <y1@yape.pe>\r\n\r\nYapeaste S/ 20.00\r\n";

        // Gmail conserva las mayúsculas con que el usuario escribió la dirección.
        var result = await CreateService().ProcessAsync(
            $"{address.Token.ToUpperInvariant()}@Gastos.Ejemplo.com", new MemoryStream(Encoding.ASCII.GetBytes(raw)));

        result.Should().Be(InboundEmailResult.Processed);
        currentUser.Verify(c => c.BeginUserScope(address.UserId), Times.Once);
        sent!.Message.Id.Should().Be("y1@yape.pe");
        sent.Message.Body.Should().Be("Yapeaste S/ 20.00");
    }

    private InboundEmailWebhookService CreateService()
        => new(addresses.Object, currentUser.Object, mediator.Object, NullLogger<InboundEmailWebhookService>.Instance);
}
