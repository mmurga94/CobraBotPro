namespace CobraBotPro.Application.Services;

public interface ILemonSqueezyApiService
{
    Task<bool> CancelSubscriptionAsync(string lemonSqueezySubscriptionId);
    Task<bool> ResumeSubscriptionAsync(string lemonSqueezySubscriptionId);
}
