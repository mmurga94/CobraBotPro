using CobraBotPro.Application.OutlookServices.IngestOutlookMessage.RequestAndHandler;
using CobraBotPro.Application.OutlookServices.SyncOutlookInbox.RequestAndHandler;
using CobraBotPro.Application.Services;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.RepositoryInterfaces;
using CobraBotPro.Infrastructure.OutlookManagement;
using FluentAssertions;
using MediatR;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging.Abstractions;
using Moq;

namespace CobraBotPro.Application.Tests.OutlookServices;

public class OutlookNotificationWorkerTests
{
    private readonly OutlookConnection connection = OutlookConnection.Create("yo@hotmail.com", "token-cifrado");
    private readonly Mock<IOutlookConnectionRepository> connections = new();
    private readonly Mock<ICurrentUserService> currentUser = new();
    private readonly Mock<IMediator> mediator = new();
    private readonly List<object> sent = [];

    public OutlookNotificationWorkerTests()
    {
        connection.UserId = Guid.NewGuid();
        connection.UpdateSubscription("sub-1", DateTime.UtcNow.AddDays(7));
        connections.Setup(r => r.GetBySubscriptionIdAsync("sub-1")).ReturnsAsync(connection);

        currentUser.Setup(c => c.BeginUserScope(It.IsAny<Guid>())).Returns(Mock.Of<IDisposable>());
    }

    [Fact]
    public async Task NewEmail_IsIngestedAsTheOwnerOfTheSubscription()
    {
        await RunAsync(new OutlookNotification("sub-1", "m1", null));

        sent.Should().ContainSingle().Which.Should().BeOfType<IngestOutlookMessageRequest>()
            .Which.MessageId.Should().Be("m1");
        currentUser.Verify(c => c.BeginUserScope(connection.UserId), Times.Once);
    }

    [Fact]
    public async Task ReauthorizationNotice_SyncsTheOwnersInbox()
    {
        await RunAsync(new OutlookNotification("sub-1", null, "reauthorizationRequired"));

        sent.Should().ContainSingle().Which.Should().BeOfType<SyncOutlookInboxRequest>();
        currentUser.Verify(c => c.BeginUserScope(connection.UserId), Times.Once);
    }

    [Fact]
    public async Task NotificationOfAnUnknownSubscription_IsIgnored()
    {
        // La segunda solo está para saber cuándo terminó la primera: se procesan de a una, en orden.
        await RunAsync(new OutlookNotification("sub-vieja", "m1", null), new OutlookNotification("sub-1", "m2", null));

        sent.Should().ContainSingle().Which.Should().BeOfType<IngestOutlookMessageRequest>()
            .Which.MessageId.Should().Be("m2");
    }

    /// <summary>Corre el worker hasta que la última notificación llega al mediator.</summary>
    private async Task RunAsync(params OutlookNotification[] notifications)
    {
        var processedLast = new TaskCompletionSource();
        mediator.Setup(m => m.Send(It.IsAny<object>(), It.IsAny<CancellationToken>()))
            .Callback<object, CancellationToken>((request, _) =>
            {
                sent.Add(request);
                processedLast.TrySetResult();
            })
            .ReturnsAsync((object?)null);

        var services = new ServiceCollection()
            .AddSingleton(connections.Object)
            .AddSingleton(currentUser.Object)
            .AddSingleton(mediator.Object)
            .BuildServiceProvider();

        var queue = new OutlookNotificationQueue();
        var worker = new OutlookNotificationWorker(
            queue, services.GetRequiredService<IServiceScopeFactory>(), NullLogger<OutlookNotificationWorker>.Instance);

        await worker.StartAsync(CancellationToken.None);
        foreach (var notification in notifications) queue.Enqueue(notification);

        await processedLast.Task.WaitAsync(TimeSpan.FromSeconds(5));
        await worker.StopAsync(CancellationToken.None);
    }
}
