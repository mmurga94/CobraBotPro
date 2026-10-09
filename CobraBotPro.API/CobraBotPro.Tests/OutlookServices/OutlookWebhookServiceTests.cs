using System.Text.Json;
using CobraBotPro.Infrastructure.OutlookManagement;
using FluentAssertions;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging.Abstractions;

namespace CobraBotPro.Application.Tests.OutlookServices;

public class OutlookWebhookServiceTests
{
    private readonly OutlookNotificationQueue queue = new();

    [Fact]
    public async Task NewEmailNotification_IsQueuedWithItsMessage()
    {
        CreateService().Enqueue(Json("""
            {
              "value": [{
                "subscriptionId": "sub-1",
                "clientState": "secreto-de-cerdito",
                "changeType": "created",
                "resource": "Users/u1/Messages/m1",
                "resourceData": { "@odata.type": "#Microsoft.Graph.Message", "id": "m1" }
              }]
            }
            """), lifecycle: false);

        (await DrainAsync()).Should().Equal(new OutlookNotification("sub-1", "m1", null));
    }

    [Fact]
    public async Task NotificationWithoutOurClientState_IsDropped()
    {
        CreateService().Enqueue(Json("""
            {
              "value": [
                { "subscriptionId": "sub-1", "clientState": "otro", "resourceData": { "id": "m1" } },
                { "subscriptionId": "sub-1", "resourceData": { "id": "m2" } },
                { "subscriptionId": "sub-1", "clientState": "secreto-de-cerdito", "resourceData": { "id": "m3" } }
              ]
            }
            """), lifecycle: false);

        (await DrainAsync()).Should().Equal(new OutlookNotification("sub-1", "m3", null));
    }

    [Fact]
    public async Task LifecycleNotice_IsQueuedWithItsEvent()
    {
        CreateService().Enqueue(Json("""
            {
              "value": [{
                "subscriptionId": "sub-1",
                "clientState": "secreto-de-cerdito",
                "lifecycleEvent": "reauthorizationRequired"
              }]
            }
            """), lifecycle: true);

        (await DrainAsync()).Should().Equal(new OutlookNotification("sub-1", null, "reauthorizationRequired"));
    }

    private OutlookWebhookService CreateService()
    {
        var configuration = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?> { ["Microsoft:WebhookClientState"] = "secreto-de-cerdito" })
            .Build();

        return new OutlookWebhookService(queue, configuration, NullLogger<OutlookWebhookService>.Instance);
    }

    private static JsonElement Json(string json)
    {
        using var document = JsonDocument.Parse(json);
        return document.RootElement.Clone();
    }

    /// <summary>Lo que hay en la cola. La cola nunca se cierra: se deja de esperar al rato.</summary>
    private async Task<List<OutlookNotification>> DrainAsync()
    {
        var drained = new List<OutlookNotification>();
        using var timeout = new CancellationTokenSource(TimeSpan.FromMilliseconds(200));

        try
        {
            await foreach (var notification in queue.ReadAllAsync(timeout.Token))
                drained.Add(notification);
        }
        catch (OperationCanceledException)
        {
        }

        return drained;
    }
}
