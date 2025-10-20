using System.Text.Json.Serialization;

namespace CobraBotPro.Infrastructure.SubscriptionManagement;

internal sealed class LemonSqueezyWebhookDto
{
    [JsonPropertyName("meta")]
    public LemonSqueezyMetaDto? Meta { get; init; }

    [JsonPropertyName("data")]
    public LemonSqueezyDataDto? Data { get; init; }
}

internal sealed class LemonSqueezyMetaDto
{
    [JsonPropertyName("event_name")]
    public string? EventName { get; init; }

    [JsonPropertyName("custom_data")]
    public Dictionary<string, string>? CustomData { get; init; }
}

internal sealed class LemonSqueezyDataDto
{
    [JsonPropertyName("id")]
    public string? Id { get; init; }

    [JsonPropertyName("attributes")]
    public LemonSqueezySubscriptionAttributesDto? Attributes { get; init; }
}

internal sealed class LemonSqueezySubscriptionAttributesDto
{
    [JsonPropertyName("status")]
    public string? Status { get; init; }

    [JsonPropertyName("renews_at")]
    public DateTimeOffset? RenewsAt { get; init; }

    [JsonPropertyName("ends_at")]
    public DateTimeOffset? EndsAt { get; init; }

    [JsonPropertyName("custom_data")]
    public Dictionary<string, string>? CustomData { get; init; }
}
