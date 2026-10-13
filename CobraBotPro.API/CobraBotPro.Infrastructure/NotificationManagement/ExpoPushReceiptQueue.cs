using System.Threading.Channels;
using CobraBotPro.Domain.Enums;

namespace CobraBotPro.Infrastructure.NotificationManagement;

/// <summary>Una push que Expo aceptó: el id de su receipt y a qué dispositivo iba.</summary>
internal sealed record ExpoPushTicket(string ReceiptId, string Token, DevicePlatform Platform, Guid UserId);

/// <summary>Las push que aceptó un envío, a revisar después de <see cref="SentAt"/>.</summary>
internal sealed record SentExpoPushes(DateTime SentAt, IReadOnlyList<ExpoPushTicket> Tickets);

/// <summary>
/// Push que Expo aceptó, a la espera de que <see cref="ExpoPushReceiptWorker"/> revise si llegaron a Apple o
/// Google. Vive en memoria: si el contenedor se reinicia, las que estaban esperando quedan sin revisar.
/// </summary>
internal class ExpoPushReceiptQueue
{
    private readonly Channel<SentExpoPushes> channel =
        Channel.CreateUnbounded<SentExpoPushes>(new UnboundedChannelOptions { SingleReader = true });

    public void Enqueue(IReadOnlyList<ExpoPushTicket> tickets)
        => channel.Writer.TryWrite(new SentExpoPushes(DateTime.UtcNow, tickets));

    public IAsyncEnumerable<SentExpoPushes> ReadAllAsync(CancellationToken cancellationToken)
        => channel.Reader.ReadAllAsync(cancellationToken);
}
