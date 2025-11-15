using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using CobraBotPro.Application.Services;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace CobraBotPro.Infrastructure.Services;

public class LemonSqueezyApiService(
    HttpClient httpClient,
    IConfiguration configuration,
    ILogger<LemonSqueezyApiService> logger) : ILemonSqueezyApiService
{
    private const string BaseUrl = "https://api.lemonsqueezy.com/v1";

    public async Task<bool> CancelSubscriptionAsync(string lemonSqueezySubscriptionId)
    {
        var apiKey = configuration["LemonSqueezy:ApiKey"];
        if (string.IsNullOrEmpty(apiKey))
        {
            logger.LogError("La clave API de LemonSqueezy no está configurada");
            throw new InvalidOperationException("La clave API de LemonSqueezy no está configurada");
        }

        httpClient.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", apiKey);
        httpClient.DefaultRequestHeaders.Accept.Add(new MediaTypeWithQualityHeaderValue("application/vnd.api+json"));

        var requestUrl = $"{BaseUrl}/subscriptions/{lemonSqueezySubscriptionId}";

        try
        {
            var response = await httpClient.DeleteAsync(requestUrl);

            if (response.IsSuccessStatusCode)
            {
                logger.LogInformation(
                    "Successfully cancelled subscription {SubscriptionId} in LemonSqueezy",
                    lemonSqueezySubscriptionId);
                return true;
            }

            var errorContent = await response.Content.ReadAsStringAsync();
            logger.LogError(
                "Failed to cancel subscription {SubscriptionId}. Status: {StatusCode}, Response: {Response}",
                lemonSqueezySubscriptionId,
                response.StatusCode,
                errorContent);

            return false;
        }
        catch (Exception ex)
        {
            logger.LogError(
                ex,
                "Exception occurred while cancelling subscription {SubscriptionId}",
                lemonSqueezySubscriptionId);
            throw;
        }
    }

    public async Task<bool> ResumeSubscriptionAsync(string lemonSqueezySubscriptionId)
    {
        var apiKey = configuration["LemonSqueezy:ApiKey"];
        if (string.IsNullOrEmpty(apiKey))
        {
            logger.LogError("La clave API de LemonSqueezy no está configurada");
            throw new InvalidOperationException("La clave API de LemonSqueezy no está configurada");
        }

        httpClient.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", apiKey);
        httpClient.DefaultRequestHeaders.Accept.Clear();
        httpClient.DefaultRequestHeaders.Accept.Add(new MediaTypeWithQualityHeaderValue("application/vnd.api+json"));

        var requestUrl = $"{BaseUrl}/subscriptions/{lemonSqueezySubscriptionId}";

        var payload = new
        {
            data = new
            {
                type = "subscriptions",
                id = lemonSqueezySubscriptionId,
                attributes = new
                {
                    cancelled = false
                }
            }
        };

        var jsonContent = JsonSerializer.Serialize(payload);
        var content = new StringContent(jsonContent, Encoding.UTF8, "application/vnd.api+json");

        try
        {
            var response = await httpClient.PatchAsync(requestUrl, content);

            if (response.IsSuccessStatusCode)
            {
                logger.LogInformation(
                    "Successfully resumed subscription {SubscriptionId} in LemonSqueezy",
                    lemonSqueezySubscriptionId);
                return true;
            }

            var errorContent = await response.Content.ReadAsStringAsync();
            logger.LogError(
                "Failed to resume subscription {SubscriptionId}. Status: {StatusCode}, Response: {Response}",
                lemonSqueezySubscriptionId,
                response.StatusCode,
                errorContent);

            return false;
        }
        catch (Exception ex)
        {
            logger.LogError(
                ex,
                "Exception occurred while resuming subscription {SubscriptionId}",
                lemonSqueezySubscriptionId);
            throw;
        }
    }
}
