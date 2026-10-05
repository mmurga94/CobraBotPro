using CobraBotPro.Application.Services;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Configuration;
using System.Text.Json;

namespace CobraBotPro.Infrastructure.Services;

public class ExchangeRateService(HttpClient httpClient, IMemoryCache cache, IConfiguration config) : IExchangeRateService
{
    private readonly string _appId = config["OpenExchangeRates:AppId"]
        ?? throw new InvalidOperationException("OpenExchangeRates:AppId no configurado");

    public async Task<decimal?> GetRateAsync(string fromCurrency, string toCurrency, DateTime date, CancellationToken ct = default)
    {
        if (fromCurrency.Equals(toCurrency, StringComparison.OrdinalIgnoreCase))
            return 1m;

        var dateStr = date.Date.ToString("yyyy-MM-dd");
        var cacheKey = $"oxr_rates_{dateStr}";

        if (!cache.TryGetValue(cacheKey, out Dictionary<string, decimal>? rates) || rates is null)
        {
            bool isToday = date.Date == DateTime.UtcNow.Date;
            string url = isToday
                ? $"https://openexchangerates.org/api/latest.json?app_id={_appId}"
                : $"https://openexchangerates.org/api/historical/{dateStr}.json?app_id={_appId}";

            var response = await httpClient.GetAsync(url, ct);
            if (!response.IsSuccessStatusCode)
                return null;

            using var stream = await response.Content.ReadAsStreamAsync(ct);
            using var doc = await JsonDocument.ParseAsync(stream, cancellationToken: ct);

            rates = doc.RootElement
                .GetProperty("rates")
                .EnumerateObject()
                .ToDictionary(p => p.Name, p => p.Value.GetDecimal());

            var expiration = isToday
                ? DateTime.UtcNow.Date.AddDays(1)
                : DateTime.UtcNow.AddDays(30);

            cache.Set(cacheKey, rates, expiration);
        }

        // Cross-rate: openexchangerates free plan always uses USD as base
        // from→to = (USD→to) / (USD→from)
        if (!rates.TryGetValue(toCurrency.ToUpperInvariant(), out var toRate))
            return null;

        if (!fromCurrency.Equals("USD", StringComparison.OrdinalIgnoreCase)
            && !rates.TryGetValue(fromCurrency.ToUpperInvariant(), out _))
            return null;

        var rateTo = fromCurrency.Equals("USD", StringComparison.OrdinalIgnoreCase)
            ? toRate
            : toRate / rates[fromCurrency.ToUpperInvariant()];

        return rateTo;
    }
}
