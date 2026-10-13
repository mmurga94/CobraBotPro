using System.Text.Json;

namespace CobraBotPro.Infrastructure.NotificationManagement;

/// <summary>
/// Lo que Expo dice de una push: al enviarla, el ticket (si la aceptó, con el id de su receipt) y, más tarde,
/// el receipt (si llegó a Apple o Google). Si falló, <paramref name="Error"/> es el código
/// (<c>DeviceNotRegistered</c>, <c>InvalidCredentials</c>...) y <paramref name="Message"/> lo explica.
/// </summary>
internal sealed record ExpoPushResult(bool Ok, string? ReceiptId, string? Error, string? Message)
{
    /// <summary>La app se desinstaló o el token rotó: no hay que seguir enviándole.</summary>
    public const string DeviceNotRegistered = "DeviceNotRegistered";

    /// <summary>Un ticket por mensaje, en el mismo orden en que se mandaron.</summary>
    public static IReadOnlyList<ExpoPushResult> ReadTickets(string responseBody)
    {
        using var document = JsonDocument.Parse(responseBody);

        return document.RootElement.TryGetProperty("data", out var tickets) && tickets.ValueKind == JsonValueKind.Array
            ? tickets.EnumerateArray().Select(Read).ToList()
            : [];
    }

    /// <summary>Por id de receipt. Los que Expo todavía no tiene no vienen.</summary>
    public static IReadOnlyDictionary<string, ExpoPushResult> ReadReceipts(string responseBody)
    {
        using var document = JsonDocument.Parse(responseBody);

        return document.RootElement.TryGetProperty("data", out var receipts) && receipts.ValueKind == JsonValueKind.Object
            ? receipts.EnumerateObject().ToDictionary(r => r.Name, r => Read(r.Value))
            : new Dictionary<string, ExpoPushResult>();
    }

    private static ExpoPushResult Read(JsonElement result) => new(
        Ok: Text(result, "status") == "ok",
        ReceiptId: Text(result, "id"),
        Error: result.TryGetProperty("details", out var details) && details.ValueKind == JsonValueKind.Object
            ? Text(details, "error")
            : null,
        Message: Text(result, "message"));

    private static string? Text(JsonElement element, string property)
        => element.TryGetProperty(property, out var value) && value.ValueKind == JsonValueKind.String ? value.GetString() : null;
}
