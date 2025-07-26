using System.Text.Json;

namespace CobraBotPro.Infrastructure.Helpers;
internal class Deserialize
{
    internal static bool TryDeserialize<T>(string json, out T? result)
    {
        JsonSerializerOptions options = new()
        {
            PropertyNameCaseInsensitive = true
        };


        try
        {
            result = JsonSerializer.Deserialize<T>(json, options);
            return result is not null;
        }
        catch (JsonException)
        {
            result = default;
            return false;
        }
    }
}
