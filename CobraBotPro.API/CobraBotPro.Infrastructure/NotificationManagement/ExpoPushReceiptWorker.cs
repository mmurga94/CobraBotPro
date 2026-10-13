using System.Net.Http.Json;
using CobraBotPro.Domain.Enums;
using CobraBotPro.Domain.RepositoryInterfaces;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace CobraBotPro.Infrastructure.NotificationManagement;

/// <summary>
/// Revisa si las push que Expo aceptó llegaron a Apple (APNs) o a Google (FCM). El 200 del envío solo dice que
/// Expo las recibió: credenciales que faltan o vencieron, un token que ya no existe o un mensaje muy largo
/// aparecen recién en el receipt, y sin revisarlo la push se pierde sin dejar rastro en los logs.
/// </summary>
internal class ExpoPushReceiptWorker(
    ExpoPushReceiptQueue queue,
    IHttpClientFactory httpClientFactory,
    IServiceScopeFactory scopeFactory,
    ILogger<ExpoPushReceiptWorker> logger) : BackgroundService
{
    private const string ReceiptsEndpoint = "https://exp.host/--/api/v2/push/getReceipts";

    // Lo que recomienda Expo: los receipts suelen estar antes, pero con carga pueden tardar.
    private static readonly TimeSpan Delay = TimeSpan.FromMinutes(15);

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        await foreach (var sent in queue.ReadAllAsync(stoppingToken))
        {
            // Salen en el orden en que se mandaron: esperar a la primera no atrasa a las que siguen.
            var wait = sent.SentAt + Delay - DateTime.UtcNow;
            if (wait > TimeSpan.Zero) await Task.Delay(wait, stoppingToken);

            try
            {
                await CheckAsync(sent.Tickets, stoppingToken);
            }
            catch (Exception ex) when (ex is not OperationCanceledException || !stoppingToken.IsCancellationRequested)
            {
                logger.LogError(ex, "Error revisando los receipts de Expo.");
            }
        }
    }

    internal async Task CheckAsync(IReadOnlyList<ExpoPushTicket> tickets, CancellationToken cancellationToken)
    {
        var httpClient = httpClientFactory.CreateClient(nameof(ExpoPushReceiptWorker));
        var response = await httpClient.PostAsJsonAsync(
            ReceiptsEndpoint, new { ids = tickets.Select(t => t.ReceiptId) }, cancellationToken);
        var responseBody = await response.Content.ReadAsStringAsync(cancellationToken);

        if (!response.IsSuccessStatusCode)
        {
            logger.LogWarning("Expo respondió {StatusCode} al pedir los receipts: {Body}", (int)response.StatusCode, responseBody);
            return;
        }

        var receipts = ExpoPushResult.ReadReceipts(responseBody);
        var unregistered = new List<string>();

        foreach (var ticket in tickets)
        {
            var provider = ticket.Platform == DevicePlatform.Ios ? "Apple" : "Google";

            if (!receipts.TryGetValue(ticket.ReceiptId, out var receipt))
            {
                // Pasado este tiempo, Expo dice que el problema es suyo.
                logger.LogWarning("Expo no tiene el receipt de la push del usuario {UserId} ({Platform}).",
                    ticket.UserId, ticket.Platform);
            }
            else if (receipt.Ok)
            {
                // Si aun así no apareció en el teléfono, el problema está ahí (permisos, modo concentración...).
                logger.LogInformation("{Provider} recibió la push del usuario {UserId} ({Platform}).",
                    provider, ticket.UserId, ticket.Platform);
            }
            else if (receipt.Error == ExpoPushResult.DeviceNotRegistered)
            {
                logger.LogInformation("{Provider} ya no reconoce un dispositivo del usuario {UserId}: se borra su token.",
                    provider, ticket.UserId);
                unregistered.Add(ticket.Token);
            }
            else
            {
                logger.LogWarning("{Provider} no recibió la push del usuario {UserId} ({Platform}): {Error}. {Message}",
                    provider, ticket.UserId, ticket.Platform, receipt.Error, receipt.Message);
            }
        }

        if (unregistered.Count == 0) return;

        await using var scope = scopeFactory.CreateAsyncScope();
        var deviceTokenRepository = scope.ServiceProvider.GetRequiredService<IDeviceTokenRepository>();
        foreach (var token in unregistered)
            await deviceTokenRepository.DeleteAsync(token);
    }
}
