using System.Net;
using System.Text;
using System.Text.Json;
using CobraBotPro.Domain.Entities;
using CobraBotPro.Domain.Enums;
using CobraBotPro.Domain.RepositoryInterfaces;
using CobraBotPro.Infrastructure.NotificationManagement;
using FluentAssertions;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Moq;

namespace CobraBotPro.Application.Tests.NotificationManagement;

/// <summary>
/// El 200 de Expo solo dice que recibió la push. Si Expo no la aceptó, o si después Apple o Google no la
/// recibieron, tiene que quedar en los logs: si no, una push que no llega no deja rastro.
/// </summary>
public class ExpoPushReceiptsTests
{
    private static readonly Guid UserId = Guid.NewGuid();

    private readonly StubHttpHandler http = new();
    private readonly Mock<IDeviceTokenRepository> deviceTokens = new();

    [Fact]
    public async Task Send_QueuesTheAcceptedPushesAndLogsTheRejectedOnes()
    {
        var ios = Token("ExponentPushToken[ios]", DevicePlatform.Ios);
        var uninstalled = Token("ExponentPushToken[uninstalled]", DevicePlatform.Android);
        var android = Token("ExponentPushToken[android]", DevicePlatform.Android);
        deviceTokens.Setup(r => r.GetForCurrentUserAsync()).ReturnsAsync([ios, uninstalled, android]);
        http.Respond("""
            {
              "data": [
                { "status": "ok", "id": "receipt-ios" },
                { "status": "error", "message": "not a registered push notification recipient", "details": { "error": "DeviceNotRegistered" } },
                { "status": "error", "message": "Unable to retrieve the FCM server key", "details": { "error": "InvalidCredentials" } }
              ]
            }
            """);
        var queue = new ExpoPushReceiptQueue();
        var logger = new ListLogger<ExpoPushNotificationService>();

        await new ExpoPushNotificationService(new HttpClient(http), deviceTokens.Object, queue, logger)
            .SendToCurrentUserAsync("Confirma el reenvío de Gmail", "Toca para confirmar el reenvío.");

        var sent = await NextAsync(queue);
        sent.Tickets.Should().Equal(new ExpoPushTicket("receipt-ios", "ExponentPushToken[ios]", DevicePlatform.Ios, UserId));
        deviceTokens.Verify(r => r.DeleteAsync("ExponentPushToken[uninstalled]"), Times.Once);
        deviceTokens.Verify(r => r.DeleteAsync(It.IsAny<string>()), Times.Once);
        logger.Warnings.Should().ContainSingle().Which.Should().Contain("InvalidCredentials").And.Contain("Android");
    }

    [Fact]
    public async Task Receipts_LogWhyAppleOrGoogleDidNotGetThePush()
    {
        http.Respond("""
            {
              "data": {
                "r-ok": { "status": "ok" },
                "r-credentials": { "status": "error", "message": "Could not find APNs credentials", "details": { "error": "InvalidCredentials" } },
                "r-uninstalled": { "status": "error", "message": "The recipient device is not registered with FCM.", "details": { "error": "DeviceNotRegistered" } }
              }
            }
            """);
        var logger = new ListLogger<ExpoPushReceiptWorker>();

        await Worker(logger).CheckAsync(
            [
                new ExpoPushTicket("r-ok", "ExponentPushToken[ok]", DevicePlatform.Ios, UserId),
                new ExpoPushTicket("r-credentials", "ExponentPushToken[ios]", DevicePlatform.Ios, UserId),
                new ExpoPushTicket("r-uninstalled", "ExponentPushToken[uninstalled]", DevicePlatform.Android, UserId),
                new ExpoPushTicket("r-missing", "ExponentPushToken[missing]", DevicePlatform.Android, UserId),
            ],
            CancellationToken.None);

        JsonDocument.Parse(http.Bodies.Single()).RootElement.GetProperty("ids").EnumerateArray()
            .Select(id => id.GetString()).Should().Equal("r-ok", "r-credentials", "r-uninstalled", "r-missing");
        http.Urls.Single().Should().Be("https://exp.host/--/api/v2/push/getReceipts");

        logger.Warnings.Should().HaveCount(2);
        logger.Warnings.Should().Contain(w => w.Contains("Apple no recibió") && w.Contains("InvalidCredentials"));
        logger.Warnings.Should().Contain(w => w.Contains("no tiene el receipt"));
        logger.Infos.Should().Contain(i => i.StartsWith("Apple recibió"));

        // Solo el que Google ya no reconoce: un problema de credenciales no es culpa del dispositivo.
        deviceTokens.Verify(r => r.DeleteAsync("ExponentPushToken[uninstalled]"), Times.Once);
        deviceTokens.Verify(r => r.DeleteAsync(It.IsAny<string>()), Times.Once);
    }

    private ExpoPushReceiptWorker Worker(ILogger<ExpoPushReceiptWorker> logger)
    {
        var httpClientFactory = new Mock<IHttpClientFactory>();
        httpClientFactory.Setup(f => f.CreateClient(It.IsAny<string>())).Returns(() => new HttpClient(http));

        var scopeFactory = new ServiceCollection()
            .AddSingleton(deviceTokens.Object)
            .BuildServiceProvider()
            .GetRequiredService<IServiceScopeFactory>();

        return new ExpoPushReceiptWorker(new ExpoPushReceiptQueue(), httpClientFactory.Object, scopeFactory, logger);
    }

    private static DeviceToken Token(string token, DevicePlatform platform)
    {
        var deviceToken = DeviceToken.Create(token, platform);
        deviceToken.UserId = UserId;
        return deviceToken;
    }

    private static async Task<SentExpoPushes> NextAsync(ExpoPushReceiptQueue queue)
    {
        using var timeout = new CancellationTokenSource(TimeSpan.FromSeconds(1));
        await foreach (var sent in queue.ReadAllAsync(timeout.Token))
            return sent;

        throw new InvalidOperationException("La cola se cerró sin push.");
    }

    private class StubHttpHandler : HttpMessageHandler
    {
        private string response = "{}";

        public List<string> Urls { get; } = [];

        public List<string> Bodies { get; } = [];

        public void Respond(string body) => response = body;

        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            Urls.Add(request.RequestUri!.AbsoluteUri);
            Bodies.Add(await request.Content!.ReadAsStringAsync(cancellationToken));
            return new HttpResponseMessage(HttpStatusCode.OK) { Content = new StringContent(response, Encoding.UTF8, "application/json") };
        }
    }

    private class ListLogger<T> : ILogger<T>
    {
        private readonly List<(LogLevel Level, string Message)> entries = [];

        public IEnumerable<string> Warnings => entries.Where(e => e.Level == LogLevel.Warning).Select(e => e.Message);

        public IEnumerable<string> Infos => entries.Where(e => e.Level == LogLevel.Information).Select(e => e.Message);

        public IDisposable? BeginScope<TState>(TState state) where TState : notnull => null;

        public bool IsEnabled(LogLevel logLevel) => true;

        public void Log<TState>(LogLevel logLevel, EventId eventId, TState state, Exception? exception, Func<TState, Exception?, string> formatter)
            => entries.Add((logLevel, formatter(state, exception)));
    }
}
