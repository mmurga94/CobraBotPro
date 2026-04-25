using System.Text.Json.Serialization;

namespace CobraBotPro.Infrastructure.SubscriptionManagement;

public class RevenueCatWebhookDto
{
    [JsonPropertyName("event")]
    public RevenueCatEventDto? Event { get; set; }

    [JsonPropertyName("api_version")]
    public string? ApiVersion { get; set; }
}

public class RevenueCatEventDto
{
    [JsonPropertyName("type")]
    public string? Type { get; set; }

    [JsonPropertyName("app_user_id")]
    public string? AppUserId { get; set; }

    [JsonPropertyName("original_app_user_id")]
    public string? OriginalAppUserId { get; set; }

    [JsonPropertyName("transferred_from")]
    public List<string>? TransferredFrom { get; set; }

    [JsonPropertyName("transferred_to")]
    public List<string>? TransferredTo { get; set; }

    [JsonPropertyName("id")]
    public string? Id { get; set; }
}
