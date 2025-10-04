using System.Text.Json.Serialization;

namespace CobraBotPro.Application.DebtorServices.GetWhatsAppMessage.Models;

public class GetWhatsAppMessageResponse
{
    [property: JsonPropertyName("phone")]
    public string Phone { get; init; } = string.Empty;

    [property: JsonPropertyName("message")]
    public string Message { get; init; } = string.Empty;

    [property: JsonPropertyName("whatsapp_url")]
    public string WhatsAppUrl { get; init; } = string.Empty;
}
